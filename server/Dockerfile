FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 gcc g++ libc6-dev openjdk-17-jdk-headless && rm -rf /var/lib/apt/lists/*
COPY vendor/ /opt/vendor/
RUN python3 -I /opt/vendor/install.py && rm -rf /opt/vendor
WORKDIR /opt/runner
COPY project.py job.py adapters.py Compile.java ./
ENV LANG=C.UTF-8
RUN javac -proc:none Compile.java
ENV HOME=/tmp TMPDIR=/tmp JDK_JAVAC_OPTIONS="-J-Xmx160m -J-XX:ActiveProcessorCount=1 -J-XX:+UseSerialGC"
USER 65534:65534
ENTRYPOINT ["python3","-B","job.py"]
