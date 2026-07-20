# AxisLab ECS deployment

Production uses Nginx on port 80, Vite static assets in `/var/www/axislab`,
and one Uvicorn worker on `127.0.0.1:8000`.

Tracked deployment files contain no credentials. Copy `backend/.env.example`
to `/opt/axislab/.env`, set the Bailian China key on the server, and keep that
file readable only by the `axislab` service account.

## Backend

Synchronize `backend/app`, `backend/pyproject.toml`, and `backend/uv.lock` to
`/opt/axislab`, run `uv sync`, then install `axislab-api.service`. SQLite data
is stored at `/opt/axislab/data/axislab.db` and survives service restarts.

## Frontend and Nginx

Run `npm ci && npm run build` in `frontend`, then publish the contents of
`frontend/dist` to `/var/www/axislab`. `axislab-nginx.conf` is a location
include for Alibaba Cloud Linux's existing default `server` block. Back up the
active include, install the new file, run `nginx -t`, and reload only after it
passes.

Verify loopback `/health`, public `/`, `/health`, `/docs`, a hashed asset, SPA
fallback, a representative `/api/lessons` request, and the browser console.
HTTPS requires a user-controlled domain and separate certificate authorization.
