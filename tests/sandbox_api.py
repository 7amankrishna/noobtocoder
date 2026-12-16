"""Closed fixtures only. Requires a fresh loopback API with tracing enabled."""
import json
import urllib.request
from pathlib import Path

cases = json.loads(Path(__file__).with_name("v3_fixtures.json").read_text())
failed = []
for idx in (4, 0, 5, 7, 3):
    lang, name, source, stdin, expected = cases[idx]
    payload = dict(language=lang, source=source, input=stdin)
    for route in ("run", "trace"):
        req = urllib.request.Request("http://127.0.0.1:8080/" + route,
                                     data=json.dumps(payload).encode(),
                                     headers={"Content-Type":"application/json",
                                              "Origin":"http://localhost:8000"})
        with urllib.request.urlopen(req, timeout=25) as reply:
            result = json.load(reply)
        try:
            assert result["exitCode"] == 0 and not result["error"]
            text = result["output"]
            if route == "trace":
                events = [json.loads(row) for row in text.splitlines()]
                assert any(e[1] for e in events)
                assert not any(e[3]=="error" for e in events)
                text = "".join(e[2] for e in events)
            assert text == expected
            print("VERIFIED", route, lang, name, flush=True)
        except (ValueError, AssertionError, IndexError):
            print("MISMATCH", route, lang, str(result)[-580:], flush=True)
            failed.append((route, name))
assert not failed, failed
