# Robotics Scene Renderer 技术文档

## 目标

渲染器将受验证的教学场景 JSON 转换为可操作的机器人学可视化。它服务于两类输入：

1. **题目驱动**：Agent 从题干、DH 表或题图提取关节、符号和约束；
2. **概念驱动**：Agent 从白名单教学模板选择最小、清晰的示例机器人。

渲染器不执行 Agent 生成的代码，也不接受未验证的任意三维资源。

## 数据流

```text
用户问题
  → Pedagogy Agent（目标、误区、专题）
  → Environment Agent（预设与场景配置）
  → Verification（Schema、规则、运动学、可渲染性）
  → RoboticsSceneSpec
  → Scene Compiler
  → preset + kinematic model + overlays
  → React Three Fiber Renderer
```

## 统一契约

最终响应包含已有的 `lessonSpec`、`robotSpec`、`activitySpec`，以及新增的 `sceneSpec`。前者分别承担教学、运动学和步骤职责；`sceneSpec` 是渲染器唯一的入口。

```json
{
  "version": "1.0",
  "visualPreset": "canadarm_q5",
  "topic": "forward_kinematics",
  "modelSource": "teaching_template",
  "robot": { "representation": "standard_dh", "templateId": "canadarm_d1_vs_theta2" },
  "lesson": {
    "activityTemplate": "canadarm_d1_vs_theta2",
    "controls": ["joint_1.d", "joint_2.theta"],
    "overlays": ["joint_labels", "dh_frames", "joint_axes", "symbolic_dimensions"]
  }
}
```

## 责任边界

| 层 | 责任 | 禁止事项 |
|---|---|---|
| `visualPreset` | 材质、镜头、灯光、模块尺寸、标签与末端执行器 | 影响数学计算 |
| `robot` | 关节类型、DH 参数、关节范围与状态 | 注入渲染代码 |
| `lesson` | 专题、可操作变量、叠加层、活动模板 | 开放未验证变量 |
| Compiler | 将 DH/关节链解析为渲染器状态 | 推测题目中缺失的轴或尺寸 |
| Renderer | 渲染预设和组件，响应状态变化 | 执行字符串表达式或任意脚本 |

## 内部范式

`standard_dh` 是串联机械臂的输入适配器，不是渲染器唯一的内部模型。编译后应得到：

```text
Kinematic Tree + Frame Graph + Runtime State
```

后续可增加：

- `joint_chain`：直接提供关节轴与相对位姿；
- `mobile_base`：差速、阿克曼等底盘；
- `sensors`：相机、LiDAR、力传感器；
- `environment`：物体、目标位姿、障碍物。

## 预设与模块

预设是白名单注册项。`canadarm_q5` 固定提供 bulkhead、1P+4R 结构外观、gripper、工程图标签、等距相机和可穿透 DH 箭头。`dh_chain` 是通用标准-DH 串联臂：它遍历 JSON 的关节表和正向运动学结果，自动生成关节、连杆、DH 坐标轴、标签与变量控制器。它们读取关节状态和教学叠加层，但不读取任意代码。

可复用模块包括：

- `PrismaticJoint` / `RevoluteJoint`；
- `LinkSegment`；
- `EndEffector`；
- `FrameAxes`（红色 x、蓝色 z、箭头、始终可见）；
- `DimensionLabel`；
- `Trajectory`、`VectorArrow`、`TargetPose`（后续专题）。

### `dh_chain` 圆柱关节连接规则

通用 `dh_chain` 预设使用固定规格的圆柱关节，不隐含球形关节、万向节或任意转接件。每根直连杆相对于它连接的每一个圆柱轴只能是下列两种方向：

- **端面连接**：连杆方向平行于圆柱轴；
- **侧面连接**：连杆方向垂直于圆柱轴。

其他夹角均为不可渲染结构。对于标准 DH 的单段变换，若 `a ≠ 0` 且 `d ≠ 0`，中心到中心的直线同时含有径向与轴向分量，因此是斜线，必须被拒绝；不能通过拉伸、移动或斜贴圆柱来伪造连接。若为纯 `d` 段，`alpha` 还必须使下一个圆柱轴与连杆平行或垂直（`alpha = k·π/2`）。

后端会在 JSON 场景创建时返回 `OBLIQUE_CYLINDRICAL_LINK` 或 `UNSUPPORTED_CAP_ALIGNMENT`；前端作为第二道防线不绘制无效连杆，并标出 `INVALID LINK`。需要任意 `alpha`、同时存在 `a`/`d` 偏移或复杂腕部时，JSON 必须显式选择未来的 `adapter`/`universal_joint` 模块，而不是套用 `dh_chain` 的纯圆柱规则。

## 符号题目

题目中的 `A`、`B`、`theta_1` 等必须保留为符号。视觉预设可使用固定的教学显示比例，但不能把显示比例当作题目给定的物理数值。缺少题图、轴方向或 DH 表时，场景必须标记 `unresolved` 或退回概念模板，而不能猜测为“题目原构型”。

## 当前落地范围

本次实现把 Canadarm P0 从直接传递 `d1/theta2` 改为消费 `RoboticsSceneSpec`，并在 API 响应中提供 `sceneSpec`。当前注册 `canadarm_q5` 和通用 `dh_chain` 两个预设；2R+1P、3R+1P 等普通串联臂共享同一 `dh_chain` 渲染路径。
