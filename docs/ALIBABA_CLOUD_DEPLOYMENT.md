# Proof of Alibaba Cloud Deployment

AxisLab is publicly available from Alibaba Cloud ECS at
<http://47.238.117.244>. The backend is managed by the tracked systemd unit
[`deploy/axislab-api.service`](../deploy/axislab-api.service), which starts one
Uvicorn worker on `127.0.0.1:8000` and stores durable application data under
`/opt/axislab/data`.

The tracked Nginx include
[`deploy/axislab-nginx.conf`](../deploy/axislab-nginx.conf) serves the Vite build
from `/var/www/axislab`, proxies `/api/*` and `/health` to FastAPI, applies SPA
fallback routing, and caches hashed static assets.

Qwen-compatible provider integration is implemented in
[`backend/app/providers.py`](../backend/app/providers.py). Runtime endpoint,
model, and provider names are loaded server-side from environment variables;
the API key is never included in the repository or frontend build.

## Verification endpoints

```text
GET  http://47.238.117.244/
GET  http://47.238.117.244/health
GET  http://47.238.117.244/docs
POST http://47.238.117.244/api/lessons
```

The deployment was verified with public homepage, hashed asset, SPA fallback,
health, API contract, persistent Agent trace, browser rendering, and a live
mixed 3R+1P Agent-generation request.
