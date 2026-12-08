FROM debian:bookworm AS build-deps
RUN apt-get update && apt-get install -y --no-install-recommends build-essential bison flex git pkg-config liblua5.1-0-dev liblua5.4-dev libncurses-dev libsqlite3-dev libpcre3-dev zlib1g-dev libpng-dev libfreetype-dev python-is-python3 python3-yaml ca-certificates curl && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/morgue/crawl-ref/source
ARG BUILD_JOBS=2
ENV USE_DGAMELAUNCH=y

FROM build-deps AS dcss
COPY crawl-ref/ /opt/morgue/crawl-ref/
RUN echo '0.36-a0-morguecrawl' > util/release_ver && make -j"${BUILD_JOBS}" WEBTILES=y && strip crawl

FROM build-deps AS bcrawl
COPY crawl-ref/source/webserver/contrib/ webserver/contrib/
COPY crawl-ref/settings/morgue-ascii.rc ../settings/morgue-ascii.rc
COPY crawl-ref/source/dat/defaults/webtiles-sounds.txt dat/defaults/webtiles-sounds.txt
RUN mkdir -p webserver/games.d
ARG BCRAWL_REV=d9800d219b5e0ab840c8065e44f875fa19dd63ff
COPY deploy/bcrawl-local.patch /tmp/bcrawl-local.patch
RUN curl -fsSL --retry 3 "https://codeload.github.com/b-crawl/bcrawl/tar.gz/${BCRAWL_REV}" -o /tmp/bcrawl.tgz && echo '117c2d5ee9148ac1c234b95272e25c21c71eb27a68fd03f9d1df5d36c15faeae  /tmp/bcrawl.tgz' | sha256sum -c - && mkdir .bcrawl-web && tar -xzf /tmp/bcrawl.tgz --strip-components=1 -C .bcrawl-web && cd .bcrawl-web && git apply /tmp/bcrawl-local.patch && echo 'bcrawl-1.42.1-3-g942a107' > crawl-ref/source/util/release_ver
RUN python3 webserver/contrib/install-bcrawl.py --prepared -j "${BUILD_JOBS}" && strip .bcrawl-web/crawl-ref/source/crawl

FROM debian:bookworm AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends liblua5.1-0 liblua5.4-0 libncursesw6 libpcre3 libsqlite3-0 python3-tornado python3-yaml zlib1g && rm -rf /var/lib/apt/lists/* && useradd --uid 10001 --no-create-home --home-dir /data --shell /usr/sbin/nologin crawl && install -d -o crawl -g crawl /data
ENV LANG=C.UTF-8 PYTHONDONTWRITEBYTECODE=1 CRAWL_DIR=/data/saves
WORKDIR /opt/morgue/crawl-ref/source
COPY --from=dcss /opt/morgue/crawl-ref/docs ../docs
COPY --from=dcss /opt/morgue/crawl-ref/settings ../settings
COPY --from=dcss /opt/morgue/crawl-ref/source/util/webtiles-init-player.sh util/webtiles-init-player.sh
COPY --from=dcss /opt/morgue/crawl-ref/source/crawl ./crawl
COPY --from=dcss /opt/morgue/crawl-ref/source/dat ./dat
COPY --from=dcss /opt/morgue/crawl-ref/source/webserver ./webserver
COPY deploy/bcrawl.yaml webserver/games.d/bcrawl-local.yaml
COPY --from=bcrawl /opt/morgue/crawl-ref/source/.bcrawl-web/crawl-ref/docs .bcrawl-web/crawl-ref/docs
COPY --from=bcrawl /opt/morgue/crawl-ref/source/.bcrawl-web/crawl-ref/settings .bcrawl-web/crawl-ref/settings
COPY --from=bcrawl /opt/morgue/crawl-ref/source/.bcrawl-web/crawl-ref/source/crawl .bcrawl-web/crawl-ref/source/crawl
COPY --from=bcrawl /opt/morgue/crawl-ref/source/.bcrawl-web/crawl-ref/source/dat .bcrawl-web/crawl-ref/source/dat
COPY --from=bcrawl /opt/morgue/crawl-ref/source/.bcrawl-web/crawl-ref/source/webserver/game_data .bcrawl-web/crawl-ref/source/webserver/game_data
COPY --from=bcrawl /opt/morgue/crawl-ref/source/.bcrawl-web/LICENSE /usr/share/doc/bcrawl/copyright
COPY LICENSE crawl-ref/CREDITS.txt /usr/share/doc/morguecrawl/
COPY deploy/config.yml webserver/config.yml
COPY --chmod=755 deploy/start.sh /usr/local/bin/morguecrawl
RUN ln -s /data/rcs rcs && ln -s /data/saves saves && ln -s /data/rcs/bcrawl/saves .bcrawl-web/crawl-ref/source/saves
USER crawl
EXPOSE 8080
ENTRYPOINT ["morguecrawl"]
