# AI 交互式机器人学学习环境

## MVP 产品与技术实现文档

版本：0.2
更新时间：2026-07-19
目标赛道：

- OpenAI Build Week — Education
- Qwen Cloud Global AI Hackathon — Agent Society

---

## 1. 项目概述

本项目是一个面向大学机器人学学习者的 AI 交互式学习环境。

学生可以用自然语言描述对机械臂、关节运动或 DH 参数的疑问。系统识别问题对应的学习意图，由多个专业 Agent 从白名单中选择并配置经过审核的学习活动，再由确定性运动学引擎验证，最终生成可以直接操作的机器人实验。

MVP 聚焦一个完整且可靠的学习闭环：

> 学生询问旋转关节变量 \(\theta_i\) 与移动关节变量 \(d_i\) 的区别，系统配置 Canadarm 风格的 1P+4R 机械臂。在 P0 中，学生操作第一移动关节 \(d_1\) 与第二旋转关节 \(\theta_2\)，通过三维模型、DH 表和变换矩阵理解两种运动的差异；J3–J5 保持固定以聚焦概念。

核心流程：

```text
自然语言问题
→ 学习意图与误区识别
→ 白名单活动模板选择与配置
→ Schema、规则和运动学验证
→ 三维交互与多表示同步
→ 用户预测、操作与解释
→ 基于行为证据的个性化反馈
```

本系统不是通用机器人仿真器，也不是普通聊天机器人。MVP 只承诺对受支持的 DH 学习意图生成可靠活动；无法识别或超出范围的问题会明确说明限制，并回退到默认活动或概念解释。

---

## 2. 产品价值

机器人学学生经常能够记住 DH 变换矩阵，却难以建立以下表示之间的联系：

```text
真实机械臂结构
↕
关节轴和局部坐标系
↕
DH 参数表
↕
齐次变换矩阵
↕
末端执行器运动
```

传统教材通常以静态图像和公式分别呈现这些内容。普通 AI Tutor 可以解释公式，却不能让公式与一个可操作的三维模型实时联动。

本项目把这些表示放入同一个学习环境，使学生能够：

- 在回答前预测运动结果；
- 独立修改一个关节变量；
- 观察机械臂、坐标系和末端位姿变化；
- 查看 DH 表和变换矩阵中的对应变化；
- 用自己的语言解释观察结果；
- 获得基于预测、操作和回答的针对性反馈。

核心差异化不是“使用多个 Agent”，而是：

> Agent 生成受约束的教学活动，确定性引擎保证数学正确，学生通过操作形成可观察的学习证据。

---

## 3. MVP 边界与优先级

### 3.1 P0：核心学习闭环，必须完成

1. 学生输入目标问题或其常见同义表达；
2. 系统生成结构化 `LessonSpec`；
3. 系统从白名单中选择 `canadarm_d1_vs_theta2` 活动模板；
4. 系统生成受约束的 `RobotSpec` 和 `ActivitySpec`；
5. Schema Validator 检查结构、类型、单位、范围和模板白名单；
6. Rule Validator 检查活动步骤与变量隔离；
7. Kinematics Service 验证标准 DH 和正向运动学；
8. 验证失败时，Environment Agent 根据结构化反馈修正一次；
9. 再次失败时，系统使用经过人工验证的默认配置；
10. 浏览器显示 Canadarm 1P+4R 机械臂、关节轴和局部坐标系；
11. 学生可以分别修改 \(d_1\) 和 \(\theta_2\)；
12. 三维模型、DH 表、单节矩阵和末端位姿同步更新；
13. 学生完成两次预测和一次解释；
14. 系统记录有序、可去重的操作事件；
15. 系统根据学习证据生成针对性反馈；
16. 模型或网络失败时，核心学习流程仍能使用默认活动完成。

### 3.2 P1：比赛叙事，目标完成

1. 在界面中展示 Pedagogy、Environment、Verification 三个 Agent 的职责；
2. 展示一次真实或明确标注为 recorded 的验证失败与修正 Trace；
3. 保存 Agent 输入、结构化输出、模型信息、耗时和验证结果；
4. Qwen 比赛版本真实调用 Qwen Cloud API；
5. OpenAI 比赛版本真实记录 OpenAI/Codex 的贡献；
6. 后端部署到 Alibaba Cloud；
7. 使用固定测试集比较单 Agent 与多 Agent 流程。

### 3.3 P2：增强项，不阻塞 MVP

- 在线动态生成 Manim 回顾视频；
- 对象存储和异步渲染队列；
- 同一部署中热切换两个模型 Provider；
- 更多 DH 教学模板；
- 长期学生模型和跨课程记忆。

MVP 可以播放一个预渲染的公式回顾动画。动态 Manim 渲染只有在 P0、P1 稳定后才实施。

### 3.4 明确不实现

- 任意 URDF 上传；
- 任意机械臂拓扑；
- 任意机械臂拓扑或任意模型导入；当前只支持固定的 Canadarm 1P+4R 拓扑；
- 动力学和碰撞模拟；
- 逆运动学；
- Jacobian 和奇异点；
- 用户注册和支付；
- 完整课程系统；
- 长期学生记忆；
- 模型自由生成并执行 Python、Manim、JavaScript 或 Shell 代码；
- 移动端原生应用；
- 多学科支持。

---

## 4. 核心演示场景

### 4.1 用户问题

> I don’t understand the difference between \(d_i\) and \(\theta_i\) in a DH table.

系统还应识别少量同义表达，例如：

- Which DH parameter changes for a revolute joint?
- Why does theta rotate but d translate?
- I confuse the joint variables d and theta.

### 4.2 系统生成的活动

系统选择经过审核的 `canadarm_d1_vs_theta2` 模板，并配置 Canadarm 风格的 1P+4R 机械臂：

- Joint 1：Prismatic；
- Joint 2：Revolute；
- \(d_1\)：可编辑，单位为 m；
- \(\theta_2\)：可编辑，单位为 rad；
- J3–J5 与其他 DH 参数锁定；
- 显示 \(z_0\)、\(z_1\) 和相关坐标系；
- 区分“变量直接出现的矩阵项”和“末端位姿连带变化的项”。

### 4.3 学习任务

1. 学生预测增大 \(d_1\) 会产生什么运动；
2. 学生拖动 \(d_1\) 滑块；
3. 系统显示整个活动链沿 \(z_0\) 轴的平移；
4. 学生预测增大 \(\theta_2\) 会产生什么运动；
5. 学生拖动 \(\theta_2\) 滑块；
6. 系统显示后续 Canadarm 连杆绕 \(z_1\) 轴的旋转；
7. DH 表、单节矩阵、总变换矩阵和末端位姿同步更新；
8. 学生用自己的语言解释两者的差异；
9. 系统根据预测、操作和解释提供反馈。

### 4.4 学习成功条件

学生能够说明：

- Revolute 关节的变量是 \(\theta_i\)；
- Prismatic 关节的变量是 \(d_i\)；
- 在标准 DH 中，\(\theta_i\) 表示绕 \(z_{i-1}\) 轴旋转；
- 在标准 DH 中，\(d_i\) 表示沿 \(z_{i-1}\) 轴平移；
- \(\theta_i\) 和 \(d_i\) 在单节变换矩阵中以不同方式出现；
- 关节变量的变化会通过变换链影响后续连杆和末端位姿。

成功证据至少包括：

- 两次预测中至少一次正确；
- 实际操作过两个目标变量；
- 最终解释正确识别关节类型、运动形式和对应轴。

---

## 5. 数学约定与教学准确性

### 5.1 标准 DH 约定

MVP 只支持 standard DH。单节变换定义为：

\[
{}^{i-1}T_i = R_z(\theta_i)T_z(d_i)T_x(a_i)R_x(\alpha_i)
\]

展开后：

\[
{}^{i-1}T_i =
\begin{bmatrix}
\cos\theta_i & -\sin\theta_i\cos\alpha_i & \sin\theta_i\sin\alpha_i & a_i\cos\theta_i \\
\sin\theta_i & \cos\theta_i\cos\alpha_i & -\cos\theta_i\sin\alpha_i & a_i\sin\theta_i \\
0 & \sin\alpha_i & \cos\alpha_i & d_i \\
0 & 0 & 0 & 1
\end{bmatrix}
\]

因此：

- \(\theta_i\) 的基本运动是绕 \(z_{i-1}\) 旋转；
- \(d_i\) 的基本运动是沿 \(z_{i-1}\) 平移；
- 当 \(a_i \neq 0\) 时，\(\theta_i\) 也出现在平移列的 \(a_i\cos\theta_i\) 和 \(a_i\sin\theta_i\) 中；
- 教学反馈不得说“\(\theta_i\) 只影响旋转部分”；
- 界面必须明确显示轴索引，不能只写含糊的“local z axis”。

### 5.2 矩阵高亮原则

矩阵高亮分为两类：

1. **直接依赖项**：变量在当前单节 DH 矩阵中显式出现的位置；
2. **传播影响项**：通过矩阵连乘导致总变换和末端位姿变化的位置。

两类使用不同颜色和图例，避免学生把“关节的基本运动”误解为“总矩阵中只有一个元素改变”。

---

## 6. 系统架构

```mermaid
flowchart TD
    U["学生浏览器"] --> API["FastAPI 后端"]
    API --> O["Learning Orchestrator"]

    O --> P["Pedagogy Agent"]
    P --> LS["LessonSpec"]
    LS --> E["Environment Agent"]
    E --> ES["RobotSpec + ActivitySpec"]

    ES --> SV["Schema Validator"]
    ES --> RV["Rule Validator"]
    ES --> KS["Kinematics Service"]
    ES --> VA["Verification Agent"]

    SV --> G{"全部通过?"}
    RV --> G
    KS --> G
    VA --> G

    G -- "否，首次失败" --> FB["结构化验证反馈"]
    FB --> E
    G -- "否，再次失败" --> DF["人工验证的默认活动"]
    G -- "是" --> PUB["发布活动"]
    DF --> PUB

    PUB --> UI["3D + DH 表 + 矩阵 + 任务"]
    UI --> U
    U --> TR["InteractionTrace"]
    TR --> O
    O --> FE["个性化反馈"]
    FE --> U
```

Kinematics Service 是唯一的数学真值来源，负责验证和运行时复算，避免 Validator 与 Runtime Toolbox 职责重复。

---

## 7. 模块职责

### 7.1 Learning Orchestrator

负责：

- 管理 Agent 流程和状态机；
- 校验每个 Agent 的结构化输出；
- 控制一次修正机会；
- 触发默认活动 fallback；
- 保存 Agent Trace 和 Interaction Trace；
- 触发学习反馈。

不负责数学计算、三维渲染或执行模型生成的代码。

### 7.2 Pedagogy Agent

输入用户问题、支持的学习意图、活动模板和难度范围，输出：

- 学习意图与置信度；
- 学习目标与可能误区；
- 必须观察到的因果关系；
- 推荐的白名单活动模板；
- 可判断的成功证据。

当置信度低于阈值或问题超出范围时，系统不得伪造一个通用仿真活动。

### 7.3 Environment Agent

Environment Agent 是受约束的 Learning Environment Composer。

它可以：

- 从白名单选择模板；
- 在模板允许范围内配置 DH 参数和数值范围；
- 决定显示哪些坐标系；
- 配置学习步骤、提示和矩阵高亮；
- 根据结构化验证反馈修正一次。

它不得：

- 创建任意机械臂拓扑；
- 修改核心仿真代码或正向运动学算法；
- 引用未注册的 UI 或动画组件；
- 生成并执行 Python、Manim、JavaScript 或 Shell 代码；
- 绕过 Schema、规则或运动学验证。

### 7.4 Verification Agent

负责教学层面的非确定性评审：

- 活动是否对应学习目标；
- 是否一次引入过多变量；
- 是否能暴露目标误区；
- 成功条件是否可以判断；
- 提示是否提前泄露答案；
- 是否可能强化错误理解。

Verification Agent 的意见不是数学正确性的最终依据。硬约束由 Schema、Rule Validator 和 Kinematics Service 判定。

### 7.5 Schema Validator

负责 JSON 类型、必填字段、版本、模板白名单、单位、范围、引用完整性和未知字段检查。正式 Schema 应禁止额外字段以及任何代码字段。

### 7.6 Rule Validator

负责确定性教学规则：

- 每个 interaction 步骤只开放一个核心变量；
- interaction 前存在对应 prediction；
- 活动包含最终 explanation；
- 成功证据可由事件或回答判断；
- Revolute 与 Prismatic 的变量映射正确；
- 活动步骤只能引用 RobotSpec 中存在的参数。

### 7.7 Kinematics Service

使用 Robotics Toolbox for Python，并以独立公式测试作为交叉验证。它负责：

- 从 `RobotSpec` 创建标准 DH 机器人；
- 计算每节矩阵、总变换矩阵和末端位姿；
- 验证旋转矩阵、齐次矩阵和数值范围；
- 为关键状态提供可信结果；
- 与前端计算结果进行容差比较。

### 7.8 浏览器 3D Viewer

本项目中的 Swift 指基于 WebGL 的机器人可视化工具，而不是 Apple Swift 语言。

Viewer 显示机械臂、关节运动、局部坐标系、关节轴和末端位姿。教学任务、DH 表、KaTeX 公式和反馈面板由 React 页面负责。

### 7.9 Recap Renderer

P0 使用预渲染的 `dh_theta_vs_d` 回顾动画。

若实施 P2，Renderer 只能接收经过验证的 `RecapSpec`、选择预制模板并填入允许的参数。任何情况下都禁止执行模型自由生成的 Manim 源代码。

---

## 8. 核心数据结构

以下 JSON 用于表达核心字段。正式实现以 Pydantic 模型和生成的 JSON Schema 为准，并禁止未知字段。

### 8.1 LessonSpec

```json
{
  "version": "1.0",
  "intent": "compare_canadarm_d1_and_theta2",
  "confidence": 0.96,
  "learningGoal": "distinguish Canadarm d1 and theta2 in standard DH notation",
  "misconceptions": [
    "learner treats both values as equivalent displacement"
  ],
  "requiredObservations": [
    "d_1 translates along z_0",
    "theta_2 rotates about z_1"
  ],
  "activityTemplateId": "canadarm_d1_vs_theta2",
  "difficulty": "introductory",
  "successEvidence": [
    "submits both predictions",
    "changes both target parameters",
    "explains joint type, motion and axis"
  ]
}
```

### 8.2 RobotSpec

```json
{
  "version": "1.0",
  "convention": "standard_dh",
  "templateId": "canadarm_d1_vs_theta2",
  "name": "Canadarm 1P+4R Learning Arm",
  "lengthUnit": "m",
  "angleUnit": "rad",
  "joints": [
    {
      "id": "joint_1",
      "type": "prismatic",
      "a": 0.0,
      "alpha": 1.5708,
      "d": {
        "parameterId": "joint_1.d",
        "variable": "q1",
        "default": 1.8,
        "min": 0.8,
        "max": 3.0,
        "unit": "m"
      },
      "theta": 0.0
    },
    {
      "id": "joint_2",
      "type": "revolute",
      "a": 3.85,
      "alpha": 0.0,
      "d": 0.0,
      "theta": {
        "parameterId": "joint_2.theta",
        "variable": "q2",
        "default": 0.6,
        "min": -1.5708,
        "max": 1.5708,
        "unit": "rad"
      }
    }
  ]
}
```

### 8.3 ActivitySpec

```json
{
  "version": "1.0",
  "templateId": "canadarm_d1_vs_theta2",
  "editableParameterIds": [
    "joint_1.d",
    "joint_2.theta"
  ],
  "visibleFrames": [0, 1, 2],
  "matrixHighlightMode": "direct_and_propagated",
  "steps": [
    {
      "id": "predict_d1",
      "type": "prediction",
      "parameterId": "joint_1.d",
      "answerType": "multiple_choice",
      "instruction": "Predict what will happen when Canadarm d_1 increases."
    },
    {
      "id": "interact_d1",
      "type": "interaction",
      "parameterId": "joint_1.d",
      "completionRule": "parameter_changed"
    },
    {
      "id": "predict_theta2",
      "type": "prediction",
      "parameterId": "joint_2.theta",
      "answerType": "multiple_choice",
      "instruction": "Predict what will happen when Canadarm theta_2 increases."
    },
    {
      "id": "interact_theta2",
      "type": "interaction",
      "parameterId": "joint_2.theta",
      "completionRule": "parameter_changed"
    },
    {
      "id": "explain_difference",
      "type": "explanation",
      "answerType": "free_text",
      "prompt": "Explain the difference between Canadarm d_1 and theta_2."
    }
  ]
}
```

### 8.4 VerificationResult

```json
{
  "approved": false,
  "usedFallback": false,
  "checks": {
    "schema": "passed",
    "rules": "failed",
    "kinematics": "passed",
    "renderability": "passed",
    "pedagogy": "passed"
  },
  "issues": [
    {
      "source": "rule_validator",
      "code": "VARIABLES_NOT_ISOLATED",
      "path": "steps[1]",
      "message": "The step allows theta and d to change simultaneously.",
      "suggestedFix": "Create separate interaction steps for each parameter."
    }
  ]
}
```

### 8.5 InteractionTrace

```json
{
  "version": "1.0",
  "sessionId": "session_001",
  "events": [
    {
      "eventId": "evt_001",
      "sequence": 1,
      "type": "prediction_submitted",
      "stepId": "predict_d1",
      "parameterId": "joint_1.d",
      "answer": "The Canadarm activity chain will translate.",
      "clientTimestamp": "2026-07-19T18:00:00.000Z"
    },
    {
      "eventId": "evt_002",
      "sequence": 2,
      "type": "parameter_changed",
      "stepId": "interact_d1",
      "parameterId": "joint_1.d",
      "from": 1.8,
      "to": 2.2,
      "clientTimestamp": "2026-07-19T18:00:05.000Z"
    }
  ]
}
```

服务端为事件补充接收时间，并以 `sessionId + eventId` 去重，以 `sequence` 恢复顺序。

### 8.6 AgentTrace

```json
{
  "traceId": "trace_001",
  "lessonId": "lesson_001",
  "calls": [
    {
      "agent": "pedagogy",
      "provider": "qwen",
      "model": "configured-model-name",
      "attempt": 1,
      "status": "schema_valid",
      "latencyMs": 820
    }
  ],
  "finalOutcome": "approved_after_revision"
}
```

不得在 Trace 中保存 API Key、Authorization Header 或其他密钥。

---

## 9. Agent 协作与回退流程

```mermaid
sequenceDiagram
    participant U as Student
    participant O as Orchestrator
    participant P as Pedagogy Agent
    participant E as Environment Agent
    participant V as Verification Layer
    participant K as Kinematics Service

    U->>O: 提交学习问题
    O->>P: 识别意图、目标和误区
    P-->>O: LessonSpec
    O->>E: 选择并配置白名单活动
    E-->>O: RobotSpec + ActivitySpec
    O->>V: Schema、规则、可渲染性和教学检查
    O->>K: 运动学检查

    alt 首次全部通过
        O-->>U: 发布活动
    else 首次失败
        V-->>O: 结构化问题
        O->>E: 请求一次修正
        E-->>O: 修正后的配置
        O->>V: 再次验证
        O->>K: 再次验证
        alt 再次通过
            O-->>U: 发布修正活动
        else 再次失败或超时
            O-->>U: 发布人工验证的默认活动
        end
    end

    U->>O: 预测、操作与解释
    O-->>U: 针对性反馈
```

约束：

- Environment Agent 最多修正一次；
- 任一模型调用超时或输出无法解析时，使用默认活动；
- fallback 不是错误页面，学生仍可完成完整学习闭环；
- 现场演示可以使用真实运行保存的 Agent Trace，但必须标记为 recorded trace，不伪装成实时调用。

---

## 10. API 设计

### 10.1 创建课程

```http
POST /api/lessons
```

请求：

```json
{
  "question": "What is the difference between d and theta?",
  "provider": "qwen"
}
```

生成成功：

```json
{
  "lessonId": "lesson_001",
  "status": "ready",
  "source": "generated",
  "lessonSpec": {},
  "robotSpec": {},
  "activitySpec": {},
  "verification": {}
}
```

使用回退配置时仍返回 `ready`：

```json
{
  "lessonId": "lesson_001",
  "status": "ready",
  "source": "validated_fallback",
  "fallbackReason": "model_timeout",
  "lessonSpec": {},
  "robotSpec": {},
  "activitySpec": {},
  "verification": {}
}
```

后端对模型流程设置严格超时。若需要展示逐步 Agent 状态，可以增加 SSE，但 SSE 不属于 P0。

### 10.2 验证关键关节状态

拖动滑块时由前端即时更新，避免每个指针事件都访问云端。学生停止拖动或完成步骤时，再请求后端复算：

```http
POST /api/lessons/{lessonId}/validate-state
```

请求：

```json
{
  "requestSequence": 12,
  "jointValues": {
    "joint_1.d": 2.2,
    "joint_2.theta": 0.9
  },
  "clientEndEffectorTransform": []
}
```

响应返回同一 `requestSequence`、后端变换矩阵和误差。前端忽略序号小于当前状态的旧响应，避免乱序覆盖。

### 10.3 批量提交学生行为

```http
POST /api/lessons/{lessonId}/events
```

客户端批量提交事件；服务端按 `eventId` 幂等处理。

### 10.4 获取个性化反馈

```http
POST /api/lessons/{lessonId}/feedback
```

反馈必须引用可观察证据，例如错误预测、是否实际操作参数以及最终解释，不得声称观察到未记录的行为。

### 10.5 获取回顾动画

P0：

```http
GET /api/recaps/dh-theta-vs-d
```

返回预渲染视频或浏览器公式动画地址。

P2 才增加异步创建与查询接口：

```http
POST /api/lessons/{lessonId}/recap
GET /api/renders/{jobId}
```

---

## 11. 模型适配层

业务逻辑依赖统一接口：

```ts
interface LearningModel {
  analyseQuestion(input: QuestionInput): Promise<LessonSpec>;
  composeEnvironment(input: EnvironmentInput): Promise<EnvironmentSpec>;
  critiqueEnvironment(
    input: EnvironmentReviewInput
  ): Promise<PedagogicalReview>;
  analyseInteraction(
    input: InteractionTrace
  ): Promise<LearnerFeedback>;
}
```

比赛版本只要求目标 Provider 可用：

- Qwen 提交：`QwenLearningModel` 必须真实可用；
- OpenAI 提交：`OpenAILearningModel` 必须真实可用；
- 同一部署中热切换两个 Provider 属于 P2。

环境变量：

```env
AI_PROVIDER=qwen
AI_BASE_URL=
AI_API_KEY=
AI_MODEL=
AI_TIMEOUT_SECONDS=8
```

要求：

- API Key 只存在于后端；
- 日志和 Agent Trace 对密钥及敏感 Header 脱敏；
- 所有模型响应先解析为 Schema，再进入业务流程；
- 不把模型文本直接作为可执行代码或 HTML 注入页面。

---

## 12. 前端交互设计

采用桌面优先三栏布局：

```text
┌─────────────────────────────────────────────────────────┐
│ 学习目标 / Agent 状态 / 当前步骤 / fallback 状态         │
├───────────────┬──────────────────────┬──────────────────┤
│ 对话与任务     │ 3D 机械臂            │ DH 表与公式       │
│               │                      │                  │
│ 用户问题       │ WebGL Viewer         │ 参数与单位         │
│ 预测问题       │ z₀、z₁ 与坐标系      │ 单节/总变换矩阵    │
│ AI 提示        │ 末端位姿             │ 直接/传播高亮      │
├───────────────┴──────────────────────┴──────────────────┤
│ 操作证据 / 验证结果 / 个性化反馈 / Visual Recap         │
└─────────────────────────────────────────────────────────┘
```

P0 必须能够看到：

- 当前学习目标和步骤；
- \(d_1\)、\(\theta_2\) 的单位与对应轴；
- 三维、DH 表和矩阵同步变化；
- 预测答案与实际观察的对照；
- 是否使用默认活动。

P1 增加：

- 当前哪个 Agent 正在工作；
- 初始配置为何被拒绝；
- 修正后为何通过；
- Agent Trace 是 live 还是 recorded。

可访问性要求：

- 不仅依赖颜色表达矩阵高亮类别；
- 滑块支持键盘操作和数值输入；
- 所有变量显示单位；
- 三维区域之外提供文本化当前状态。

---

## 13. 验证标准

### 13.1 Schema 验证

- 仅允许 2–3 个串联关节；
- 仅允许 Revolute 和 Prismatic；
- 仅允许 standard DH；
- 所有变量必须有 `parameterId`、单位、默认值和上下限；
- 默认值必须在范围内；
- 不允许 NaN、Infinity 和未知字段；
- 不允许未注册模板、步骤类型或组件；
- 不允许 Agent 提供任意代码；
- 所有参数引用必须能够解析到唯一关节字段。

### 13.2 规则验证

- Revolute 关节变量必须是 \(\theta\)；
- Prismatic 关节变量必须是 \(d\)；
- 每个 interaction 步骤只突出一个核心变量；
- prediction 必须先于对应 interaction；
- 必须包含可判断的 explanation 步骤；
- 成功证据必须能映射到事件或回答；
- 目标参数之外的 DH 参数必须锁定。

### 13.3 数学验证

- 所有变换矩阵为 \(4\times4\)；
- 所有矩阵元素为有限数；
- 最后一行为 \([0,0,0,1]\)；
- 旋转子矩阵满足正交性且行列式接近 1；
- 独立公式实现与 Robotics Toolbox 在固定测试向量上结果一致；
- 前端与后端计算满足以下默认容差：
  - 位置误差 `< 1e-6 m`；
  - 旋转矩阵 Frobenius 范数误差 `< 1e-6`；
  - 正交性误差 \(\lVert R^TR-I\rVert_F < 1e-8\)。

如果所选浏览器数值库无法稳定达到上述阈值，应根据实际测试记录调整，不能静默放宽。

### 13.4 教学验证

确定性规则保证活动结构；Verification Agent 补充评审：

- 活动是否对应学习目标；
- 是否能暴露目标误区；
- 提示是否提前泄露答案；
- 表述是否可能强化错误理解；
- 最终解释是否要求学生完成概念迁移。

LLM 的教学评审是辅助信号，不是安全或数学正确性的唯一保证。

### 13.5 故障与回退验证

必须自动测试：

- 模型超时；
- 模型返回非 JSON；
- Schema 不合法；
- 首次验证失败、修正成功；
- 修正仍失败并进入 fallback；
- 前端断网后默认活动仍可交互；
- 重复事件不会生成重复学习证据。

---

## 14. Agent Society 对照实验

### 14.1 测试集

准备至少 8 个固定问题。MVP 的 8 个问题应是同一受支持知识点的不同表达、误区或难度，而不是八个完全不同的机器人学主题。

示例类别：

- 直接询问 \(d\) 和 \(\theta\) 的差异；
- 混淆旋转和平移；
- 混淆 \(z_i\) 与 \(z_{i-1}\)；
- 只知道关节类型，不知道变量；
- 认为 \(\theta\) 只改变矩阵旋转块；
- 含有无关上下文但目标意图相同。

另设超出范围问题，测试系统是否明确拒绝或回退，不计入活动生成成功率。

### 14.2 比较流程

单 Agent：

```text
用户问题 → 直接生成 EnvironmentSpec → 硬验证
```

多 Agent：

```text
用户问题
→ Pedagogy Agent
→ Environment Agent
→ Verification Agent
→ 最多一次修正
→ 硬验证
→ EnvironmentSpec 或 fallback
```

### 14.3 指标

- Schema 首次通过率；
- 规则首次通过率；
- 数学验证通过率；
- 活动可渲染率；
- 教学目标覆盖率；
- 最终发布成功率；
- fallback 使用率；
- 平均修正次数；
- 总模型调用次数；
- 端到端完成时间；
- 同一问题重复运行的一致性；
- 学习任务完成率。

所有提交数字必须来自实际运行结果，并注明样本量、模型、Prompt/Schema 版本和运行日期。

---

## 15. 技术栈

### 前端

- React 或现有 Web 框架；
- Swift WebGL Viewer；
- KaTeX；
- TypeScript 确定性状态计算；
- 基础 CSS/UI 组件。

### 后端

- Python FastAPI；
- Pydantic / JSON Schema；
- Robotics Toolbox for Python；
- 确定性 DH 公式实现；
- 结构化日志和自动化测试。

### P2 动画

- Manim Community；
- FFmpeg；
- LaTeX；
- 异步任务队列和对象存储。

### 云与模型

- Alibaba Cloud 后端计算；
- Qwen Cloud API；
- 可选 OpenAI API；
- 对象存储只在动态视频实施时需要。

---

## 16. 开发顺序

### 阶段一：确定性垂直切片

1. 定义 Pydantic `RobotSpec` 和测试向量；
2. 实现标准 DH 单节矩阵和正向运动学；
3. 使用 Robotics Toolbox 交叉验证；
4. 在浏览器显示固定 Canadarm 1P+4R 机械臂；
5. 实现 \(d_1\)、\(\theta_2\) 操作；
6. 同步 DH 表、矩阵和末端位姿；
7. 完成数学和前后端一致性测试。

退出条件：不调用任何模型时，默认活动能够完整运行。

### 阶段二：学习交互

1. 添加预测、操作和解释步骤；
2. 添加直接依赖与传播影响高亮；
3. 记录并批量上传 Interaction Trace；
4. 实现基于规则的基础反馈；
5. 加入离线和错误状态。

退出条件：学生可以完成学习闭环，所有成功证据均可从 Trace 判断。

### 阶段三：Agent Society

1. 实现目标比赛所需的一个 Provider；
2. 实现 Pedagogy Agent；
3. 实现受约束的 Environment Agent；
4. 实现 Verification Agent；
5. 实现一次修正和默认活动 fallback；
6. 保存完整 Agent Trace；
7. 实现基于 Trace 的个性化反馈。

退出条件：模型超时、输出非法或修正失败均不会阻断学习活动。

### 阶段四：部署与比赛材料

1. 部署 Alibaba Cloud 后端；
2. 配置在线 Demo；
3. 添加架构图、README、许可证和测试说明；
4. 运行并记录对照实验；
5. 准备真实 live Trace 和明确标注的 recorded fallback Trace；
6. 录制比赛演示视频。

### 阶段五：可选增强

1. 创建固定 Manim 模板；
2. 定义和验证 `RecapSpec`；
3. 完成异步渲染和对象存储；
4. 增加第二个模型 Provider；
5. 增加更多白名单学习模板。

---

## 17. MVP 验收条件

### 17.1 P0 核心验收

- [x] 在线页面可以打开；
- [x] 用户可以输入目标问题或其常见同义表达；
- [x] 系统产生结构化 `LessonSpec`、`RobotSpec` 和 `ActivitySpec`；
- [x] 无模型时默认活动仍可完整运行；
- [x] 可以显示 Canadarm 1P+4R 机械臂、\(z_0\) 和 \(z_1\)；
- [x] 可以独立修改 \(d_1\) 和 \(\theta_2\)；
- [x] 3D 模型、DH 表、单节矩阵和总变换正确更新；
- [x] 前后端数学结果通过固定测试和误差阈值；
- [x] 学生可以完成两次预测、两次操作和一次解释；
- [x] 操作记录有序、可去重并能够保存；
- [x] 系统能够依据真实学习证据生成针对性反馈；
- [x] 模型、网络或验证失败时自动进入默认活动；
- [x] 模型输出不能执行任意代码或注入任意组件。

### 17.2 P1 比赛验收

- [x] 至少三个 Agent 的职责可在代码中识别；
- [x] Agent 输出采用严格 Schema；
- [ ] 至少展示一次真实或明确标注为 recorded 的验证失败与修正；
- [x] Agent Trace 记录模型、耗时、尝试次数和最终结果；
- [x] Qwen 版本真实调用中国版阿里云百炼 Qwen API；
- [x] 后端部署在 Alibaba Cloud；
- [ ] OpenAI 版本如提交，真实记录 Codex/OpenAI 模型贡献；
- [x] 至少一个预渲染或浏览器公式回顾可以播放；
- [ ] 对照实验数字来自实际运行；
- [ ] 仓库包含测试、README 和许可证。

### 17.3 P2 不作为 MVP 完成条件

- [ ] 动态 Manim 渲染；
- [ ] 视频对象存储；
- [ ] 双 Provider 热切换；
- [ ] 多个机器人学活动模板。

---

## 18. 三分钟演示脚本

### 0:00–0:20：问题

机器人学学生能够看到 DH 公式，却难以理解参数如何对应真实运动。

### 0:20–0:40：用户提问

输入：

> What is the difference between \(d_i\) and \(\theta_i\)?

系统识别学习目标和可能误区。

### 0:40–1:05：Agent Society

展示：

- Pedagogy Agent 定义学习目标；
- Environment Agent 选择并配置白名单活动；
- Verification Layer 发现两个变量没有隔离；
- Environment Agent 修正；
- 硬验证和教学验证通过。

如果展示 recorded Trace，界面必须明确标注。

### 1:05–2:00：核心交互

展示：

- Canadarm 1P+4R 机械臂与 \(z_0\)、\(z_1\)；
- 学生先做错误预测；
- 修改 \(d_1\)，观察沿 \(z_0\) 平移；
- 查看直接矩阵项和传播影响；
- 修改 \(\theta_2\)，观察绕 \(z_1\) 旋转；
- 查看 DH 表、矩阵和末端位姿同步更新。

### 2:00–2:30：自适应反馈

学生提交解释。系统引用其错误预测和实际操作，说明概念差异，并指出 \(\theta\) 不只是让矩阵左上角发生变化。

### 2:30–2:45：视觉回顾

播放预渲染或浏览器公式动画。动态 Manim 不是现场演示的单点故障。

### 2:45–3:00：技术说明

说明：

- Agent 只在白名单和 Schema 内决策；
- Kinematics Service 保证数学正确；
- Qwen/OpenAI 模型的真实用途；
- Alibaba Cloud 部署；
- 失败时仍可使用已验证活动完成学习闭环。

---

## 19. 主要风险与缓解措施

| 风险 | 影响 | 缓解措施 |
|---|---|---|
| 模型输出不稳定 | 活动无法生成 | 严格 Schema、一次修正、默认活动 fallback |
| 实时云端计算延迟 | 滑块和三维不同步 | 前端即时计算，关键状态后端复算 |
| DH 表述误导学生 | 强化错误概念 | 明确 \(z_{i-1}\)，区分直接项与传播影响 |
| 多 Agent 只有表演价值 | 评委质疑必要性 | 展示可测的拒绝原因和对照实验 |
| 动态视频渲染失败 | 现场演示中断 | MVP 使用预渲染或浏览器动画 |
| 支持范围被过度理解 | 用户输入任意问题后失望 | 明示受支持意图，低置信度时拒绝或解释 |
| 前后端数值不一致 | 破坏可信度 | 固定测试向量、请求序号、明确容差 |
| Trace 泄露密钥 | 安全问题 | 后端保管密钥，日志脱敏，禁止记录 Header |

---

## 20. 项目定义

一句话定义：

> An AI-native robotics learning environment where specialized agents turn a supported learner question into a mathematically verified, interactive robot experiment.

短标语：

> Ask a robotics question. Get a verified experiment you can manipulate.

---

## 21. 最终设计原则

1. 学习闭环优先于功能数量；
2. Agent 负责意图、教学决策和受约束配置；
3. 确定性引擎负责数学计算和硬验证；
4. Environment Agent 只使用白名单模板，不自由生成仿真程序；
5. 浏览器负责流畅交互，后端负责关键状态复算；
6. Verification Agent 负责教学批评，不替代数学验证；
7. Schema、规则、运动学和 fallback 共同保护执行边界；
8. 学生的预测、操作和解释必须形成可观察证据；
9. 第一版只把一个 DH 学习闭环做到准确、流畅、可复现；
10. 不为展示“多 Agent”增加无意义角色或虚构实时过程；
11. 动态 Manim、双 Provider 和更多模板不能阻塞核心 MVP；
12. 产品必须诚实表达支持范围和回退状态。
