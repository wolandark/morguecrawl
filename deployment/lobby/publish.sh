#!/bin/bash
# Publish the anonymous shell and assets from London's running WebTiles release.
# Run from the operator checkout. Reset links and sockets use live WebTiles.
set -euo pipefail
cd "$(dirname "$0")/../.."
lon=(ssh -F deployment/london/ssh_config morguecrawl-london)
lobby=(ssh -F deployment/lobby/ssh_config morguecrawl-lobby)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

"${lon[@]}" 'cd /opt/morguecrawl && docker compose exec -T webtiles tar -C webserver -czf - static' > "$stage/static.tgz"
tar -xzf "$stage/static.tgz" -C "$stage"
rm "$stage/static.tgz"
for host in morguecrawl.xyz www.morguecrawl.xyz 144.172.119.69 lon.morguecrawl.xyz nl.morguecrawl.xyz; do
    "${lon[@]}" "cd /opt/morguecrawl && docker compose exec -T webtiles python3 - '$host'" > "$stage/$host.html" <<'PY'
import sys
from urllib.request import Request, urlopen

host = sys.argv[1]
request = Request("http://127.0.0.1:8080/", headers={"Host": host, "X-Forwarded-Proto": "https"})
with urlopen(request, timeout=10) as response:
    page = response.read()
assert f'wss://{host}/socket'.encode() in page
assert b'class="lobby-regions"' in page and b'id="reset_pw_token"' not in page
sys.stdout.buffer.write(page)
PY
done
test -s "$stage/static/scripts/client.js"
test -s "$stage/static/style.css"
(cd "$stage" && find static ./*.html -type f -print0 | xargs -0 sha256sum > MANIFEST)
# Switch HTML and its versioned assets only after checking the complete transfer.

# shellcheck disable=SC2016
tar -C "$stage" -czf - . | "${lobby[@]}" 'set -eu
    install -d /srv/morguecrawl
    cd /srv/morguecrawl
    release=$(mktemp -d release.XXXXXXXX)
    tar --no-same-owner -xzf - -C "$release"
    (cd "$release" && sha256sum --quiet -c MANIFEST && rm MANIFEST)
    chmod 755 "$release"
    ln -s "$release" "$release.next"
    mv -Tf "$release.next" current'
