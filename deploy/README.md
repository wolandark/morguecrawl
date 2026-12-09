# Host Morguecrawl

Use a Linux VPS with Docker Engine and the Docker Compose plugin. The public configuration requires Compose 2.24.4 or newer. Run the commands from the root of **this fork**. The first launch compiles two C++ games, fetches the pinned bcrawl source archive, and installs system packages. It can take tens of minutes. Subsequent launches reuse the local image.

## Start by IP

```sh
docker compose up -d
docker compose logs -f webtiles
```

Open `http://YOUR-SERVER-IP:8080`. For a local test or a host with an existing reverse proxy, put `MORGUE_BIND=127.0.0.1` in the checkout's `.env`. Set `MORGUE_PORT` there if 8080 is occupied.

## Publish with HTTPS

Point the domain's DNS A record at the VPS's public IPv4 address. If you publish an AAAA record, point it at working IPv6 on the same host. Allow inbound TCP 80 and 443 in the provider firewall. Put these two lines in `.env`, substituting your own hostname.

```dotenv
COMPOSE_FILE=compose.yaml:deploy/compose.public.yaml
MORGUE_DOMAIN=crawl.example.org
```

Run `docker compose up -d` and open your domain over HTTPS. Caddy obtains and renews a certificate, redirects HTTP, and proxies the WebSocket. This configuration publishes only 80 and 443. Caddy keeps certificate state in its own named volume. If a reverse proxy already occupies those ports, use the IP configuration bound to loopback and proxy to that port with WebSocket upgrades and the original Host header.

The [production server profiles](../deployment/README.md) contain the settings for London, the US and the Netherlands. The lobby VPS serves the apex, `www`, London and Netherlands browser entry points. London and Netherlands keep their own accounts and saves. Keep port 80 reachable for certificate renewal.

## Data and upgrades

The named volume `morguecrawl_players` holds both account databases, preferences, primary saves, character slots, scores, morgues and recovery snapshots. The image ships the PixiJS clients, art, Foley, original ambient loops and music. Audio generation and the desktop bcrawl checkout are build-time development tools and are unnecessary on the VPS.

To deploy a newer checkout, run `docker compose up -d --build`. Keep the Compose project name and player volume across releases. To take a consistent backup, stop WebTiles gracefully before running tar.

```sh
docker compose stop webtiles
docker compose run --rm --no-deps -T --entrypoint tar webtiles -C /data -czf - . > morguecrawl-players.tar.gz
docker compose up -d
```

To restore onto a fresh deployment, build the image with `docker compose build webtiles`, then run the command below against an **empty player volume** and start the service. The archive contains account hashes and private saves. Store a copy outside the VPS.

```sh
docker compose run --rm --no-deps -T --entrypoint tar webtiles -C /data --no-same-owner -xzf - < morguecrawl-players.tar.gz
docker compose up -d
```

For a first migration from the native checkout, stop the native server after players save. Make the same archive from its `crawl-ref/source` directory with `tar -czf morguecrawl-players.tar.gz rcs saves -C webserver passwd.db3 user_settings.db3`, then use the fresh-volume restore above.

## Build inputs

DCSS builds from this working tree. Improved bcrawl builds from upstream revision `d9800d219b5e0ab840c8065e44f875fa19dd63ff`, verified by SHA-256. The file `deploy/bcrawl-local.patch` holds the game source changes through the personal fork revision `942a10761091c03668f4f35f18fb9fef0ce4195d`. The existing installer applies the same WebTiles, graphics, and save-slot patches used by the native deployment. Both executables use the upstream public-server build flag and run as the unprivileged `crawl` user.

The two engines can build in parallel. Each defaults to two compiler jobs, for up to four total. On a smaller VPS, set `BUILD_JOBS=1` in `.env`.

## VPS starting size

For a small public server that builds its images on the VPS, start with **4 shared x86-64 vCPUs, 8 GB RAM, 80 GB SSD or NVMe, a public IPv4 address, and provider backups**. Debian 13 or Ubuntu 24.04 LTS are suitable host images. Choose a region near your players. In a local smoke test, WebTiles used about 27 MiB idle and 155 MiB with one new character active in each edition. That measures two early-game sessions, not maximum capacity. Building both native engines, filesystem cache and game recordings account for the extra headroom. Rendering and audio playback happen in each player's browser. Revisit sizing using `docker stats`, disk usage and your provider's transfer graph as the player population grows.
