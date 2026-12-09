# Production servers

Run these commands from the repository root. On each VPS deployment files live under `/opt/morguecrawl`.

| Profile | Public lobby | VPS IPv4 | Browser DNS |
| --- | --- | --- | --- |
| [Lobby](lobby/) | `morguecrawl.xyz`, `www.morguecrawl.xyz` | `144.172.119.69` | Proxied |
| [London](london/) | `lon.morguecrawl.xyz` | `153.75.88.127` | Proxied to lobby |
| [US](us/) | `us.morguecrawl.xyz` | `144.172.89.161` | Proxied |
| [Netherlands](nl/) | `nl.morguecrawl.xyz` | `104.194.132.100` | Proxied to lobby |

Each game-region directory contains the Compose environment, effective Caddyfile, Cloudflare A records, SSH client configuration and the VPS's public ED25519 host key. The DNS files use Cloudflare's API fields. A TTL of `1` means Auto. The zone uses Full TLS for proxied records. The regional SSH records point directly to the VPS addresses.

## Lobby frontend

The lobby host serves the anonymous page and static assets for the apex, www, London and Netherlands hostnames. Caddy forwards game traffic over WireGuard and verifies the regional HTTPS certificate. The apex and www use London's accounts and saves. The Netherlands hostname uses the Netherlands backend. US connects directly to its own region. Visitors can open the US lobby or download a desktop build while their region reconnects.

The lobby listens on UDP 51820. London and the Netherlands initiate connections to it and route only the peer tunnel addresses. Each of the three hosts has a `deployment/<profile>/morgue-wg.conf` and its own private key at `/etc/wireguard/morgue-peer.key`. On a new host install `wireguard-tools`, generate a private key with mode 0600, and put the matching public key in the other peer's profile. Install the profile as `/etc/wireguard/morgue-wg.conf` and run `systemctl enable --now wg-quick@morgue-wg`. Restore the tunnels before enabling the lobby proxy.

The lobby uses the Debian Caddy service and the backports version for public IP certificates. Run these commands on a new Debian 13 lobby host with the deployment profile in place.

```sh
apt-get install -t trixie-backports caddy
install -m 644 /opt/morguecrawl/deployment/lobby/Caddyfile /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile
systemctl enable --now caddy
systemctl reload caddy
```

From the operator checkout, run `deployment/lobby/publish.sh` after a London frontend release. This publishes the anonymous HTML and matching assets together under `/srv/morguecrawl/current`. Caddy manages its certificate storage under `/var/lib/caddy`.

To check a rollout, verify HTTPS on each public hostname and open its WebSocket. The lobby, London and Netherlands homepages carry the `X-Morguecrawl-Lobby` header. On the lobby VPS, `wg show morgue-wg latest-handshakes` reports peer handshakes. Check origin HTTPS with `curl --resolve lon.morguecrawl.xyz:443:10.243.84.2 https://lon.morguecrawl.xyz/` and repeat for `nl.morguecrawl.xyz` at `10.243.84.3`.

## Use a game-region profile

For example, connect from the operator checkout with the US profile. The US and Netherlands profiles use the operator's `~/.ssh/work` identity.

```sh
ssh -F deployment/us/ssh_config morguecrawl-us
```

On the VPS, select the profile for that machine. On a fresh checkout, link the profile as the default Compose environment before starting the services. Use `london`, `us` or `nl` for the region.

```sh
cd /opt/morguecrawl
region=us
ln -s "deployment/$region/compose.env" .env
docker compose config --quiet
docker compose up -d
```

To inspect a particular profile from the checkout, run `docker compose --env-file deployment/us/compose.env config`. London's environment sets `MORGUE_DOMAIN=153.75.88.127` because its [Caddyfile](london/Caddyfile) serves both its IP and its DNS names. Its [Compose override](london/compose.host.yaml) mounts that file. The root paths `compose.host.yaml` and `Caddyfile.host` link to the London files for existing deployments.

## Shared settings

| Setting | Source |
| --- | --- |
| Services, build jobs, health check, restart policy, logging, open file limit and player volume | [compose.yaml](../compose.yaml) |
| Public ports, certificate volume, Caddy image and WebTiles upstream | [Public Compose override](../deploy/compose.public.yaml) and [regional Caddy template](../deploy/Caddyfile) |
| Runtime image, service user and both engine builds | [Dockerfile](../Dockerfile) and [bcrawl game patch](../deploy/bcrawl-local.patch) |
| Startup command and writable directories | [start.sh](../deploy/start.sh) |
| WebTiles defaults and database paths | [config.py](../crawl-ref/source/webserver/config.py) and [config.yml](../deploy/config.yml) |
| Game modes, executables, client assets and save paths | [DCSS definitions](../crawl-ref/source/webserver/games.d/base.yaml) and [bcrawl definition](../deploy/bcrawl.yaml) |
| Region links in the lobby | [client.html](../crawl-ref/source/webserver/templates/client.html) |

All three game hosts run Debian 13 on amd64 with Docker Engine and Compose. Public traffic enters Caddy on TCP 80 and 443. Caddy forwards HTTPS and WebSocket requests to `webtiles:8080` on the Compose network. Each host owns its `morguecrawl_players` and `morguecrawl_certificates` volumes. Accounts, saves and certificate private keys live in those volumes. See the [hosting guide](../deploy/README.md) for build, backup and restore commands.

## Terminal play over SSH

Connect from a terminal with the username and password registered in the regional WebTiles lobby. Replace USERNAME in the command.

```sh
ssh -p 2222 -l USERNAME ssh-lon.morguecrawl.xyz
ssh -p 2222 -l USERNAME ssh-us.morguecrawl.xyz
ssh -p 2222 -l USERNAME ssh-nl.morguecrawl.xyz
```

Each regional lobby checks its own accounts. Selecting an edition resumes that account’s terminal character. Browser saves are separate. Previous guest and SSH-key save directories stay on disk and require an operator to establish ownership before migration.

TCP 2222 uses a socket-activated game gateway and the regional SSH host key. The gateway checks passwords through the running WebTiles container, including bans and account holds. Administrative SSH remains on TCP 22. The game runs in a read-only, network-isolated container with a per-account save directory. Each region has eight simultaneous game slots and a separate 2 GiB save filesystem at `/srv/crawlplayers`.

Build the image on the x86-64 Linux workstation with the tested native console binaries in each checkout at `crawl-ref/source/crawl-console`.

```sh
deploy/ssh/build-image "$PWD" "$HOME/Documents/Code/bcrawl"
docker save morguecrawl-console:local | gzip -1 > /tmp/morguecrawl-console.tar.gz
```

Build the Linux amd64 gateway in `deploy/ssh/gateway` with `CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -o /tmp/morgue-game-gateway .`. Copy it to the game host alongside the image. On a game host with Docker, systemd and sudo, load the image and install the listener. The installer preserves existing player storage.

```sh
docker load < /tmp/morguecrawl-console.tar.gz
cd /opt/morguecrawl
deploy/ssh/install /tmp/morgue-game-gateway
systemctl status morguecrawl-game.socket
```

A new connection uses the installed gateway. Updating the game image takes effect on the next player connection. The game listener uses the regional ED25519 host key recorded in this directory.
