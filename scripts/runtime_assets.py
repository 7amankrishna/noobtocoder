"""Fetch only pinned distribution artifacts at build time. No runtime package manager."""
import hashlib, io, json, pathlib, struct, tarfile, urllib.request, gzip, zipfile, os, time

root = pathlib.Path(__file__).resolve().parents[1]
dest = root/"public"/"runtimes"
dest.mkdir(exist_ok=True, parents=True)
cache = root/".runtime-cache"
cache.mkdir(exist_ok=True)
base="https://raw.githubusercontent.com/taybenlor/runno/af05728f02d907210d28587b4c32a306e79e312e/langs/"
python="https://github.com/brettcannon/cpython-wasi-build/releases/download/v3.13.17/python-3.13.17-wasi_sdk-24.zip"


def get(url, digest):
    path=cache/digest
    for attempt in range(3):
        try:
            if not path.exists():
                with urllib.request.urlopen(url,timeout=60) as response:
                    path.write_bytes(response.read())
            data=path.read_bytes()
            if hashlib.sha256(data).hexdigest()!=digest:
                path.unlink()
                raise ValueError("Unexpected artifact digest for "+url)
            return data
        except OSError:
            if attempt==2:
                raise
            time.sleep(2)


def pack(name, files):
    data=bytearray()
    offsets={}
    for k,v in files.items():
        offsets[k]=[len(data),len(v)]
        data.extend(v)
    header=json.dumps(offsets,separators=(",",":")).encode()
    compressed=gzip.compress(struct.pack("<I",len(header))+header+data,compresslevel=6,mtime=0)
    (dest/(name+".pack")).write_bytes(compressed)
    print(name,len(compressed),"compressed bytes")


with zipfile.ZipFile(io.BytesIO(get(python,"ceec2512d4bf2d2377a4791603e9879329c9b6aa0e7514a19ef827cdefe3b274"))) as z:
    pack("cpython-31317",{n:z.read(n) for n in z.namelist() if not n.endswith("/")})
    (dest/"PYTHON-LICENSE.txt").write_bytes(z.read("LICENSE"))
for name,digest in [("clang","2a466f0e990329d3230b869d04fc20803eae96a7feb3a3f6c93e25a77b8aed1d"),
                    ("wasm-ld","36419ed202011765222098d7701218378b67f634d50f0a4625059ae2c9860f48")]:
    pack(name,{"module":get(base+name+".wasm",digest)})
with tarfile.open(fileobj=io.BytesIO(get(base+"clang-fs.tar.gz","7ed12063619882e4dfa710ab371fc91848b256f85a4075747e8bd5c167902b50"))) as archive:
    print("Archives",[x.name for x in archive if x.name.endswith(".a")])
    pack("sysroot",{x.name:archive.extractfile(x).read() for x in archive if x.isfile() or x.islnk()})
