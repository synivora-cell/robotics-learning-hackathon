# AxisLab

**A verified multi-agent robotics learning environment for Track 3: Agent Society**

[Live demo](http://47.238.117.244) ·
[Devpost submission text](SUBMISSION.md) ·
[Architecture](docs/ARCHITECTURE.md) ·
[Alibaba Cloud deployment proof](docs/ALIBABA_CLOUD_DEPLOYMENT.md) ·
[Agent baseline results](docs/AGENT_BASELINE_RESULTS.json) ·
[Three-minute demo script](docs/DEMO_SCRIPT.md) ·
[MIT License](LICENSE)

AxisLab helps university robotics learners connect standard-DH symbols to physical
motion. A learner asks a natural-language question; specialized Qwen agents turn it
into a constrained lesson and robot topology; deterministic verification checks every
package before the browser renders it. The learner then predicts, manipulates, observes,
and explains motion in a synchronized 3D robot, DH table, and transformation matrices.

The public application runs on Alibaba Cloud ECS:

- **Demo:** <http://47.238.117.244>
- **Health:** <http://47.238.117.244/health>
- **API documentation:** <http://47.238.117.244/docs>
- No account or login is required.

## Why an Agent Society?

A single model call must simultaneously reason about pedagogy, produce a complete robot
schema, wire an activity, and preserve mathematical consistency. AxisLab divides this
work into explicit roles:

1. **Pedagogy Agent** — identifies the learning goal, misconceptions, observations, and
   success evidence.
2. **Environment Agent** — selects a reviewed template or proposes only an ordered 2–8
   joint revolute/prismatic topology.
3. **Verification Agent** — deterministic trusted code checks schemas, parameter
   isolation, renderability, activity wiring, and forward kinematics.
4. **Revision loop** — a rejected environment proposal receives structured issue codes
   and one correction attempt; another failure activates a verified fallback.

Qwen output is never executed as Python, JavaScript, shell, or rendering code. Trusted
code compiles the approved topology into controlled standard-DH geometry and activity
steps.

## Measured single-agent baseline

Track 3 asks teams to show a measurable improvement over a single-agent baseline. The
repository therefore includes a reproducible comparison using the same configured Qwen
model and four fixed requests for exact mixed R/P joint orders.

| System | Exact topology + verification success | Median latency |
|---|---:|---:|
| Single Agent generating the complete package | 0 / 4 | 15.08 s |
| AxisLab Agent Society | 4 / 4 | 13.82 s |

In this run, every direct single-agent response failed to produce valid complete JSON,
while every Agent Society response matched the requested topology and passed the common
deterministic verifier without fallback. The task-decomposed system was also about 8.4%
faster at the median despite using two focused Qwen calls. This is a small one-run
engineering benchmark, not a statistical study; cloud latency and model output can vary.

See the [method and reproduction command](backend/benchmarks/README.md) and the
[case-level results](docs/AGENT_BASELINE_RESULTS.json).

## Core capabilities

- Qwen-powered Pedagogy and Environment agents with strict structured outputs.
- Deterministic schema, rule, renderability, and standard-DH kinematic verification.
- Natural-language compilation of ordered mixed 2–8 joint R/P serial robots.
- One structured Environment revision after verification rejection.
- Human-verified server fallback and a browser-local fallback for API outages.
- Interactive Three.js robots synchronized with the DH table, local matrices, total
  transform, joint frames, and end-effector position.
- Prompt-routed Cartesian, cylindrical, and spherical coordinate visualizers with
  interactive decomposition paths, conversion formulas, and singularity explanations.
- A prediction → manipulation → explanation → evidence-feedback learning flow driven by
  `ActivitySpec.steps` rather than hard-coded UI stages.
- Frontend/backend end-effector pose consistency checks to a tolerance of `1e-6`.
- Idempotent interaction-event submission and SQLite persistence for lessons, traces,
  and learner evidence.
- Secret-free Agent traces with roles, models, latency, attempts, token counts, outputs,
  and verification issue codes.
- Direct validated JSON scene creation for custom standard-DH data.

## Architecture

```mermaid
flowchart LR
    Learner["Learner browser"] --> Nginx["Nginx on Alibaba Cloud ECS"]
    Nginx -->|"/ and /assets"| Vite["Vite + React"]
    Nginx -->|"/api and /health"| API["FastAPI on 127.0.0.1:8000"]
    API --> Orchestrator["Learning Orchestrator"]
    Orchestrator --> Pedagogy["Pedagogy Agent"]
    Orchestrator --> Environment["Environment Agent"]
    Pedagogy --> Qwen["Qwen API"]
    Environment --> Qwen
    Orchestrator --> Verification["Deterministic Verification"]
    Verification -->|"one structured revision"| Environment
    Verification --> Kinematics["Standard-DH kinematics"]
    API --> SQLite["SQLite lessons, traces, events"]
    API -->|"verified sceneSpec"| Vite
    Vite --> Viewer["3D robot + DH + matrices + feedback"]
```

The detailed trust, failure-handling, renderer, and deployment boundaries are documented
in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and
[RENDERER_ARCHITECTURE.md](RENDERER_ARCHITECTURE.md).

## Repository layout

```text
robotics-learning-hackathon/
├── backend/
│   ├── app/
│   │   ├── agents.py          # Pedagogy and Environment contracts
│   │   ├── orchestrator.py    # collaboration, revision, and fallback
│   │   ├── validation.py      # deterministic verification
│   │   ├── kinematics.py      # standard-DH forward kinematics
│   │   ├── schemas.py         # strict Pydantic API contracts
│   │   ├── storage.py         # SQLite persistence
│   │   └── providers.py       # Qwen OpenAI-compatible provider
│   ├── benchmarks/            # single-agent comparison
│   └── tests/
├── frontend/
│   └── src/
│       ├── App.tsx            # data-driven learning player
│       ├── components/        # 3D robot and matrix UI
│       ├── renderer/          # verified scene compiler
│       └── kinematics.ts      # independent client calculation
├── deploy/                    # ECS, systemd, and Nginx configuration
├── docs/                      # submission, architecture, and benchmark evidence
├── SUBMISSION.md
└── RENDERER_ARCHITECTURE.md
```

## Run locally

Requirements: Python 3.12+, [uv](https://docs.astral.sh/uv/), Node.js 20+, and
npm 10+.

### Backend

```bash
cd backend
uv sync --extra dev
cp .env.example .env
# Add an authorized QWEN_API_KEY to .env. Never commit this file.
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The example environment uses the current Alibaba Cloud Bailian China endpoint and also
documents the optional international endpoint. Secrets remain server-side.

### Frontend

```bash
cd frontend
npm ci
npm run dev -- --host=127.0.0.1
```

Open <http://127.0.0.1:5173>. Vite proxies relative `/api` requests to the local
backend. Set `VITE_AGENT_PROVIDER=template` in `frontend/.env` for deterministic
development without model calls.

## Test and reproduce

```bash
cd backend
uv run pytest -p no:cacheprovider
uv run python -m app.qwen_client
uv run python -m benchmarks.compare_agent_society \
  --output ../docs/AGENT_BASELINE_RESULTS.json

cd ../frontend
npm test
npm run lint
npm run build
```

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Service and provider configuration health |
| `POST` | `/api/lessons` | Create a template or Qwen-generated verified lesson |
| `POST` | `/api/scenes` | Validate a complete custom standard-DH scene |
| `GET` | `/api/lessons/{id}/trace` | Retrieve the secret-free Agent trace |
| `POST` | `/api/lessons/{id}/validate-state` | Compare client and server kinematics |
| `POST` | `/api/lessons/{id}/events` | Submit learner events idempotently |
| `POST` | `/api/lessons/{id}/feedback` | Generate feedback from recorded evidence |

## Mathematical convention

AxisLab currently uses standard DH only:

\[
{}^{i-1}T_i = R_z(\theta_i)T_z(d_i)T_x(a_i)R_x(\alpha_i)
\]

- `theta_i` rotates about `z_(i-1)`.
- `d_i` translates along `z_(i-1)`.
- The default Canadarm activity exposes `d_1` and `theta_2`; the generic renderer covers
  mixed serial R/P chains generated from validated JSON.

## Alibaba Cloud deployment proof

The backend runs as the `axislab-api` systemd service on Alibaba Cloud ECS. Uvicorn is
private on `127.0.0.1:8000`; Nginx serves the Vite build and proxies same-origin API
requests. SQLite data is stored at `/opt/axislab/data/axislab.db`.

- [FastAPI systemd unit](deploy/axislab-api.service)
- [Nginx routing configuration](deploy/axislab-nginx.conf)
- [Qwen provider implementation](backend/app/providers.py)
- [Deployment evidence and verification](docs/ALIBABA_CLOUD_DEPLOYMENT.md)

The demo intentionally uses the ECS public IP over HTTP. A domain and TLS certificate
are deployment enhancements, not application dependencies.

## Scope and safety boundaries

- The Agent path chooses topology; trusted code owns geometry, units, limits, identifiers,
  and renderable modules.
- Full custom DH values are accepted only through the separately validated `/api/scenes`
  contract.
- AxisLab does not execute model-generated code or load arbitrary 3D assets.
- Dynamics, inverse kinematics, collision simulation, and dynamic Manim generation are
  outside this focused standard-DH learning submission.

## License

AxisLab is released under the [MIT License](LICENSE).
