# Traefik deployment report

## Changes

- Added a multi-stage production `Dockerfile` using the Next.js standalone server.
- Added `.dockerignore` so `.env` is excluded from the Docker build context and image.
- Added `compose.yaml` with one `zodiac` application service connected to the existing external `traefik_default` network.
- Added Traefik router and service labels for `zodiac.devfor.link`, `web,websecure`, TLS, and internal port 3000.
- Configured Compose to load `.env` only at runtime with `env_file`.
- Added a Node `fetch` healthcheck against the application root path.
- Set `output: "standalone"` in `next.config.ts`.

## Verification

| Command | Result |
| --- | --- |
| `docker compose config` | Exit 0; Compose configuration is valid. |
| `docker build --tag zodiac-sign-mvp:verify .` | Exit 0; production image built successfully. |
| `docker image inspect zodiac-sign-mvp:verify --format '{{.Id}} {{.Config.Cmd}}'` | Image exists and starts with `node server.js`. |
| `docker compose config --no-interpolate` | Exit 0; confirms runtime `env_file`, Traefik labels, external network, and healthcheck without expanding secrets. |
| `git diff --check` | Exit 0. |

## Commit

`chore: add Traefik deployment configuration` (this report is included in that commit).

## Concerns

- The deployment host must already provide the external Docker network `traefik_default`.
- The runtime values in `.env` must be reachable from inside the application container; no PostgreSQL or MinIO service is included here.
- `npm ci` reports existing dependency audit findings (5 moderate and 3 high); this task does not change dependency versions.
