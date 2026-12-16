"""Dedicated Linux worker host only. Never run submissions in the API process."""
import collections
import json
import logging
import os
import selectors
import subprocess
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ORIGIN = os.environ.get("WEB_ORIGIN", "http://localhost:8000")
SLOTS = threading.BoundedSemaphore(2)
LOCK = threading.Lock()
hits = {}
from adapters import ADAPTERS


def execute(language, source, stdin, trace=False, files=None):
    name = "lens-" + uuid.uuid4().hex
    args = ["docker", "run", "--rm", "--pull=never", "--name", name,
            "--runtime=runsc", "--network=none", "--read-only",
            "--cap-drop=ALL", "--security-opt=no-new-privileges",
            "--pids-limit=64", "--memory=512m", "--memory-swap=512m",
            "--cpus=1", "--user=65534:65534", "--ulimit", "nofile=128:128",
            "--ulimit", "cpu=6:7", "--ulimit", "fsize=16777216:16777216",
            "--tmpfs", "/tmp:rw,exec,nosuid,nodev,size=64m,mode=1777",
            "--log-driver=none", "-i", "codelens-debug:local" if trace else "codelens-worker:local"]
    # A small bounded payload, no interpolation into shell commands.
    payload = json.dumps([language, source, stdin, files or {}], ensure_ascii=False).encode()
    data, diagnostics = bytearray(), bytearray()
    proc = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE)
    try:
        deadline = time.monotonic() + 12
        with selectors.DefaultSelector() as sel:
            sel.register(proc.stdout, selectors.EVENT_READ)
            sel.register(proc.stderr, selectors.EVENT_READ)
            sel.register(proc.stdin, selectors.EVENT_WRITE)
            while sel.get_map():
                wait = deadline - time.monotonic()
                if wait <= 0:
                    return "", "Job timed out.", "", 124
                for key, _ in sel.select(wait):
                    if key.fileobj is proc.stdin:
                        try:
                            payload = payload[os.write(key.fd, payload[:4096]):]
                        except BrokenPipeError:
                            payload = b""
                        if not payload:
                            sel.unregister(proc.stdin)
                            proc.stdin.close()
                    else:
                        chunk = os.read(key.fd, 4096)
                        if not chunk:
                            sel.unregister(key.fileobj)
                        (data if key.fileobj is proc.stdout else diagnostics).extend(chunk)
                        if len(diagnostics)>16384:
                            return "", "Diagnostic limit exceeded.", "", 1
                        if len(data) > (460800 if trace else 16384):
                            return "", "Trace exceeded 450 KiB." if trace else "Output exceeded 16 KiB.", "", 1
        status = proc.wait(timeout=1)
        if status == 125:
            return "", "Sandbox unavailable. Check worker configuration.", "", status
        stderr = diagnostics.decode(errors="replace")
        return data.decode(errors="replace"), (stderr or f"Exit status {status}") if status else "", stderr, status
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait()
        subprocess.run(["docker", "rm", "-f", name], timeout=4,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def allow(ip):
    with LOCK:
        now = time.monotonic()
        if len(hits) >= 4096:
            for k in list(hits):
                if not hits[k] or hits[k][-1] <= now - 60:
                    del hits[k]
            if len(hits) >= 4096:
                return False
        q = hits.setdefault(ip, collections.deque())
        while q and q[0] <= now - 60:
            q.popleft()
        if len(q) >= 12:
            return False
        q.append(now)
        return True


class Handler(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(5)

    def reply(self, status, **obj):
        data = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", ORIGIN)
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.reply(200)

    def do_GET(self):
        if self.path == "/health":
            self.reply(200, alive=True, adapters={k:v.describe() for k,v in ADAPTERS.items()}, trace_enabled=os.environ.get("ENABLE_NATIVE_TRACE")=="1")
        else:
            self.reply(404, error="Unknown route")

    def do_POST(self):
        trace = self.path == "/trace" and os.environ.get("ENABLE_NATIVE_TRACE") == "1"
        if (self.path != "/run" and not trace) or self.headers.get("Origin") != ORIGIN:
            return self.reply(403, error="Check origin and route")
        if not allow(self.client_address[0]):
            return self.reply(429, error="Try again in one minute")
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 32768 or self.headers.get_content_type() != "application/json":
                raise ValueError()
            body = json.loads(self.rfile.read(size))
            language, source, stdin = body["language"], body["source"], body.get("input", "")
            if language not in ADAPTERS or not isinstance(source, str) or not isinstance(stdin, str):
                raise ValueError()
            files = body.get("files", {})
            from project import validate
            validate(language, source, files)
            if not 0 < len(source.encode()) <= 16000 or len(stdin.encode()) > 4096:
                raise ValueError()
        except (TypeError, ValueError, KeyError, RecursionError):
            return self.reply(400, error="Invalid program, language or size")
        if not SLOTS.acquire(False):
            return self.reply(429, error="Both workers busy")
        started = time.monotonic()
        try:
            output, error, stderr, status = execute(language, source, stdin, trace, files)
            self.reply(200, output=output, error=error, stderr=stderr, exitCode=status, runtime=ADAPTERS[language].version)
        except (OSError, subprocess.SubprocessError):
            self.reply(503, error="Sandbox unavailable")
        finally:
            SLOTS.release()
            logging.info("language=%s duration=%.2f", language, time.monotonic()-started)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    ThreadingHTTPServer(("127.0.0.1", 8080), Handler).serve_forever()
