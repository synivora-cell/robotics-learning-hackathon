# AxisLab Architecture

```mermaid
flowchart LR
    Learner["Learner browser"] --> Nginx["Nginx on Alibaba Cloud ECS"]
    Nginx -->|"/ and /assets"| Vite["Vite + React static application"]
    Nginx -->|"/api and /health"| API["FastAPI on 127.0.0.1:8000"]

    API --> Orchestrator["Learning Orchestrator"]
    Orchestrator --> Pedagogy["Pedagogy Agent"]
    Orchestrator --> Environment["Environment Agent"]
    Pedagogy --> Qwen["Qwen model API"]
    Environment --> Qwen
    Orchestrator --> Verification["Deterministic Verification Agent"]
    Verification --> Kinematics["Standard-DH kinematics"]
    Verification --> Rules["Schema, rule, and renderability checks"]
    Verification -->|"one structured revision"| Environment

    API --> SQLite["SQLite lessons, traces, and events"]
    API -->|"verified SceneSpec"| Nginx
    Vite --> Viewer["Three.js robot, DH table, matrices, feedback"]
```

## Trust boundary

Qwen produces structured teaching and environment proposals. Trusted Python
code validates and compiles those proposals into allow-listed robot and activity
schemas. Model output is never evaluated as Python, JavaScript, shell, or Manim
code. The browser only receives a verified `LessonResponse`.

## Failure handling

1. The Environment proposal is checked deterministically.
2. A rejected proposal receives structured issue codes and one revision attempt.
3. A second rejection or provider failure activates a human-verified fallback.
4. The browser also contains a local verified lesson for API outages.

## Deployment boundary

Only Nginx ports are public. Uvicorn listens on loopback, runs as the unprivileged
`axislab` user, and persists data at `/opt/axislab/data/axislab.db`.
