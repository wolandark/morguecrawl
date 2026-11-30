#!/bin/sh
set -eu
umask 027
mkdir -p /data/saves /data/rcs/running /data/rcs/ttyrecs
for dir in running saves sockets ttyrecs morgues; do
    mkdir -p "/data/rcs/bcrawl/$dir"
done
exec python3 webserver/server.py -n -p 8080 "$@"
