# AxisLab

**Track 3: Agent Society — Global AI Hackathon Series with Qwen Cloud**

English submission materials: [Project description and testing](SUBMISSION.md) ·
[Architecture](docs/ARCHITECTURE.md) ·
[Alibaba Cloud deployment proof](docs/ALIBABA_CLOUD_DEPLOYMENT.md) ·
[Three-minute demo script](docs/DEMO_SCRIPT.md) · [MIT License](LICENSE)

AxisLab is a verified multi-agent robotics learning environment. A Pedagogy
Agent, Environment Agent, and deterministic Verification Agent collaborate to
turn natural-language questions into safe interactive standard-DH lessons.

AxisLab 是一个面向大学机器人学学习者的 AI 原生交互式学习环境。当前版本已经进入 MVP 阶段三 Agent Society：学生通过预测、操作和解释学习标准 DH，Qwen Agent Society 负责受约束的教学分析与活动配置。

## 当前已经实现

- 基于 Canadarm 1P+4R 拓扑的浏览器三维显示；
- API 返回经验证的 `sceneSpec`，前端通过场景编译器将其转换为渲染预设的运行时配置；
- \(d_1\) 与 \(\theta_2\) 的滑块和精确数值输入；
- 三维模型、DH 表、单节矩阵、总变换矩阵及末端位置同步；
- 标准 DH 确定性正向运动学；
- FastAPI + Pydantic 严格 Schema；
- 活动步骤、参数引用和变量隔离的规则验证；
- 前端/后端末端位姿一致性验证；
- 预测 → 操作 → 解释 → 证据反馈学习流程；
- 前端学习播放器由 `ActivitySpec.steps` 动态驱动，可覆盖 Agent 生成的全部关节变量；
- DH 表、三维关节与局部矩阵按当前 `parameterId` 联动高亮；
- JSON 场景工具和 Agent Trace 收纳为可展开的高级信息，不干扰主要学习流程；
- Interaction Event 幂等提交；
- 后端不可用时的本地验证活动 fallback；
- Qwen 驱动的 Pedagogy Agent 和 Environment Agent；
- Agent 可把自然语言中的 2–8 关节混合 R/P 顺序编译为受约束的自定义标准 DH 串联机器人；
- 确定性 Verification Agent：白名单、参数隔离、场景一致性和可渲染性检查；
- Environment 首次被拒后最多一次结构化修正，仍失败或 Provider 异常时回退安全模板；
- 包含输入/输出、延迟、模型、尝试次数和验证问题码的 Agent Trace；
- 后端自动化测试及前端 TypeScript、ESLint、生产构建。

当前版本已经部署到 Alibaba Cloud ECS：Nginx 提供 Vite 静态资源并把同源 `/api` 请求转发到仅监听 `127.0.0.1:8000` 的 FastAPI。Lesson、Agent Trace 和 Interaction Event 使用 SQLite 持久化；动态 Manim 仍不属于当前 MVP。

## 项目结构

```text
robotics-learning-hackathon/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI 路由
│   │   ├── storage.py         # SQLite Lesson、Trace 和事件持久化
│   │   ├── schemas.py         # Pydantic 数据契约
│   │   ├── kinematics.py      # 标准 DH 与正向运动学
│   │   ├── validation.py      # 规则和运动学验证
│   │   ├── agents.py          # Pedagogy/Environment 结构化 Agent
│   │   ├── providers.py       # Qwen OpenAI-compatible Provider
│   │   ├── qwen_client.py     # Provider 配置和连通性检查
│   │   ├── orchestrator.py    # 验证、一次修正与 fallback 编排
│   │   ├── feedback.py        # 基于学习证据的反馈
│   │   └── templates.py       # 人工验证的 Canadarm 默认模板
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── RobotScene.tsx
│   │   │   └── MatrixPanel.tsx
│   │   ├── renderer/
│   │   │   └── sceneCompiler.ts # sceneSpec 到 Canadarm 预设的编译边界
│   │   ├── api.ts
│   │   ├── kinematics.ts
│   │   └── defaultLesson.ts
│   └── package.json
├── mvp_doc.md
├── RENDERER_ARCHITECTURE.md     # 渲染器技术设计与统一 JSON 输入规范
└── README.md
```

## 本地运行

要求：

- Python 3.12+
- [uv](https://docs.astral.sh/uv/)
- Node.js 20+
- npm 10+

### 1. 启动后端

```powershell
cd backend
uv sync --extra dev
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API 文档位于 <http://127.0.0.1:8000/docs>，健康检查位于 <http://127.0.0.1:8000/health>。

### 2. 启动前端

打开另一个终端：

```powershell
cd frontend
npm install
npm run dev -- --host=127.0.0.1
```

访问 <http://127.0.0.1:5173>。

前端开发服务器会把 `/api` 代理到 `127.0.0.1:8000`。如果后端没有启动，页面会自动使用本地验证活动，核心交互仍然可用。

前端默认请求 `qwen` Provider。若需要无 API 消耗的确定性开发模式，在 `frontend/.env` 设置 `VITE_AGENT_PROVIDER=template`。

## 验证

后端：

```powershell
cd backend
uv run pytest
```

前端：

```powershell
cd frontend
npm run lint
npm run build
```

Qwen Cloud API 连通性：

```powershell
cd backend
Copy-Item .env.example .env
# 在 backend/.env 中填写 QWEN_API_KEY；不要提交或分享该文件
uv run python -m app.qwen_client
```

`backend/.env.example` 默认展示当前使用的中国版阿里云百炼配置，并预留了可选国际端点。不要把任何真实 Key 提交到仓库或发送到前端。

## 在线部署

- Demo：<http://47.238.117.244>
- 架构：Nginx `:80` → Vite 静态资源；`/api/*` → FastAPI `127.0.0.1:8000`
- 数据：`/opt/axislab/data/axislab.db`
- 可复现配置与操作说明：[`deploy/`](deploy/README.md)
- 当前仅提供 HTTP；域名和 HTTPS 需要单独配置证书。

## 核心 API

| 方法 | 路径 | 作用 |
|---|---|---|
| `GET` | `/health` | 服务健康检查 |
| `POST` | `/api/lessons` | 识别意图并返回模板活动或 Agent 生成的自定义 R/P `sceneSpec` |
| `GET` | `/api/lessons/{id}/trace` | 获取该活动的完整、无密钥 Agent Trace |
| `POST` | `/api/lessons/{id}/validate-state` | 复算关键关节状态并比较前后端误差 |
| `POST` | `/api/lessons/{id}/events` | 幂等提交学生事件 |
| `POST` | `/api/lessons/{id}/feedback` | 根据已记录证据生成反馈 |

## 数学约定

渲染器的输入契约、视觉预设边界与扩展路径见 [RENDERER_ARCHITECTURE.md](RENDERER_ARCHITECTURE.md)。

项目只支持 standard DH：

\[
{}^{i-1}T_i = R_z(\theta_i)T_z(d_i)T_x(a_i)R_x(\alpha_i)
\]

- \(\theta_i\) 表示绕 \(z_{i-1}\) 旋转；
- \(d_i\) 表示沿 \(z_{i-1}\) 平移；
- 当前默认活动开放 Canadarm 的 \(d_1\) 与 \(\theta_2\)，并显示固定的 J3–J5 腕部链；教学用标准 DH 截面采用 \(a_2=3.85\,m\)、\(\alpha_1=90^\circ\)。

## 当前工程边界

- Pedagogy 和 Environment 使用真实 Qwen Provider；Verification 始终是本地确定性代码；
- Lesson、Agent Trace 和 Interaction Event 保存到 SQLite；
- 支持 `canadarm_d1_vs_theta2`、`serial_2r1p`、`serial_3r1p`，以及自然语言指定的 2–8 关节混合 R/P 顺序；模型选择拓扑，可信代码生成变量、单位、范围和安全 DH 默认几何；
- 完整自定义 DH 数值仍可通过 `/api/scenes` 提交；Agent 路径当前不会自由生成任意几何体；
- Robotics Toolbox 交叉验证将在下一阶段接入；
- 不执行任何由模型自由生成的代码。

## 下一阶段

1. 加入 Robotics Toolbox 测试交叉验证；
2. 完成固定问题集的单 Agent / 多 Agent 对照实验；
3. 保存并展示明确标注的 recorded revision Trace；
4. 为域名配置 HTTPS；
5. 评估模板化 Manim 回顾，浏览器公式回顾已覆盖 MVP 演示需求。
