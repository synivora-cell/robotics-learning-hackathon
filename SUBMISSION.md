# AxisLab — Devpost Submission

## Track

**Track 3: Agent Society**

## Project description

AxisLab is an AI-native interactive robotics learning environment for university
students. A learner asks a robotics question in natural language. A Pedagogy
Agent turns the question into learning objectives and evidence criteria, an
Environment Agent proposes a constrained standard-DH robot activity, and a
deterministic Verification Agent checks schema safety, parameter isolation,
renderability, and forward kinematics before anything reaches the browser.

The learner then predicts joint motion, manipulates a verified 3D robot,
observes synchronized DH tables and transformation matrices, explains the
result, and receives evidence-based feedback. Provider errors and rejected
model output fall back to a human-verified activity instead of breaking the
lesson.

## Key features

- Distinct Pedagogy, Environment, and Verification Agent roles.
- One structured Environment revision after deterministic rejection.
- Strict Pydantic contracts; model-generated code is never executed.
- Natural-language compilation of mixed 2–8 joint revolute/prismatic chains.
- Browser 3D visualization synchronized with standard-DH forward kinematics.
- Allow-listed Cartesian, cylindrical, and spherical coordinate-system explainers
  selected directly from matching learner questions.
- Ordered, idempotent interaction evidence and personalized feedback.
- SQLite persistence for lessons, Agent traces, and interaction events.
- Graceful local fallback when the API or model provider is unavailable.
- Secret-free Agent traces containing provider, model, latency, attempts,
  token counts, and deterministic issue codes.

## Measured Agent Society advantage

The official Track 3 description asks for a measurable improvement over a
single-agent baseline. AxisLab includes a reproducible four-case comparison using
the same configured Qwen model. A case succeeds only when the returned ordered R/P
topology exactly matches the request and the common deterministic verifier approves
the complete package without fallback.

| System | Successful cases | Median latency |
|---|---:|---:|
| One Agent generating the complete package | 0 / 4 | 15.08 s |
| AxisLab Pedagogy + Environment + Verification society | 4 / 4 | 13.82 s |

The direct baseline returned invalid complete JSON in all four recorded cases. The
Agent Society returned four exact, verified topologies and was about 8.4% faster at
the median. This is a small one-run engineering benchmark rather than a statistical
study. See [`backend/benchmarks/README.md`](backend/benchmarks/README.md) and
[`docs/AGENT_BASELINE_RESULTS.json`](docs/AGENT_BASELINE_RESULTS.json).

## Live demo and testing

- Demo: <http://47.238.117.244>
- Health: <http://47.238.117.244/health>
- API documentation: <http://47.238.117.244/docs>
- No account or login is required.

Suggested judging prompt:

> Create a serial robot with three revolute joints and one prismatic joint,
> then explain how each joint affects the end-effector pose.

Expected result: the status changes from API connected to Math verified, the
Agent trace ends in `approved`, and the rendered robot contains exactly 3R+1P.

## Alibaba Cloud proof

The public application is served by an Alibaba Cloud ECS instance. Nginx serves
the Vite application and proxies same-origin API requests to a private Uvicorn
listener. See:

- [`deploy/axislab-api.service`](deploy/axislab-api.service)
- [`deploy/axislab-nginx.conf`](deploy/axislab-nginx.conf)
- [`backend/app/providers.py`](backend/app/providers.py)
- [`docs/ALIBABA_CLOUD_DEPLOYMENT.md`](docs/ALIBABA_CLOUD_DEPLOYMENT.md)

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Reproducibility

Backend:

```bash
cd backend
uv sync --extra dev
uv run pytest
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend:

```bash
cd frontend
npm ci
npm test
npm run lint
npm run build
npm run dev
```

Copy `backend/.env.example` to `backend/.env` and supply your own authorized
Qwen API key. Secrets are never sent to the browser or committed.

## Significant work completed during the hackathon

AxisLab was built into a complete verified learning system during the submission
period: multi-agent orchestration, deterministic validation and revision,
generic mixed-joint rendering, learning evidence capture, SQLite persistence,
automated tests, and Alibaba Cloud ECS deployment were implemented as part of
the hackathon work.

## Demonstration video

The final Devpost entry must link a public YouTube, Vimeo, or Youku video under
three minutes. The repository includes the recording plan in
[`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md); the public video URL must be added
to Devpost after upload.

## License

MIT — see [`LICENSE`](LICENSE).
