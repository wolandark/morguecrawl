# Production servers

Run these commands from the repository root. On each VPS the checkout lives at `/opt/morguecrawl`.

| Profile | Public lobby | Origin IPv4 | Cloudflare DNS |
| --- | --- | --- | --- |
| [London](london/) | `morguecrawl.xyz`, `www.morguecrawl.xyz` | `153.75.88.127` | Proxied |
| [US](us/) | `us.morguecrawl.xyz` | `144.172.89.161` | Proxied |
| [Netherlands](nl/) | `nl.morguecrawl.xyz` | `104.194.132.100` | DNS only |

Each directory contains the Compose environment, effective Caddyfile, Cloudflare A records, SSH client configuration and the VPS's public ED25519 host key. The DNS files use Cloudflare's API fields. A TTL of `1` means Auto. The zone uses Full TLS for proxied records. In the Netherlands the browser validates Caddy's certificate directly. The Netherlands IP has intermittently presented a different SSH key and HTTPS certificate. The SSH profile pins the key of `vps-e9f21dc0`.

## Use a profile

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

All three hosts run Debian 13 on amd64 with Docker Engine and Compose. Public traffic enters Caddy on TCP 80 and 443. Caddy forwards HTTPS and WebSocket requests to `webtiles:8080` on the Compose network. Each host owns its `morguecrawl_players` and `morguecrawl_certificates` volumes. Accounts, saves and certificate private keys live in those volumes. See the [hosting guide](../deploy/README.md) for build, backup and restore commands.
