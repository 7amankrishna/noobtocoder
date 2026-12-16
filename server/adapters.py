"""One manifest for the API and both sandbox images. No host-side compiler calls."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Adapter:
    version: str
    filename: str
    build: tuple
    run: tuple
    observer: str
    libraries: tuple

    def describe(self):
        return dict(runtime=self.version, file=self.filename, observer=self.observer,
                    dependencies="image-only", examples=self.libraries,
                    capabilities=["stdout", "diagnostics", "locations", "locals", "frames"])


JVM = ("java", "-XX:ActiveProcessorCount=1", "-XX:+UseSerialGC", "-Xmx128m")
JAVA_BUILD = JVM + ("-cp", "/opt/runner", "Compile")
ADAPTERS = {
    "python": Adapter("CPython 3.11", "main.py", (), ("python3", "-E", "-s", "-B", "main.py"),
                      "sys.settrace", ("heapq", "math", "collections", "itertools", "statistics", "random", "functools", "bisect")),
    "java": Adapter("OpenJDK 17", "Main.java", JAVA_BUILD, JVM + ("-cp", "/tmp"),
                    "JDI", ("java.util", "java.io", "java.math", "java.time", "java.util.stream")),
    "c": Adapter("GCC 12 · C17", "main.c",
                 ("gcc","-std=c17","-g","-O0","-fno-omit-frame-pointer","main.c","-o","main","-lm","-pthread"),
                 ("./main",), "GDB", ("stdio.h","stdlib.h","string.h","math.h","stdbool.h")),
    "cpp": Adapter("G++ 12 · C++20", "main.cpp",
                   ("g++","-std=c++20","-g","-O0","-fno-omit-frame-pointer","main.cpp","-o","main","-pthread"),
                   ("./main",), "GDB", ("iostream","vector","algorithm","queue","map","set","stack")),
}
