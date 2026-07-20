import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import {
  BadgeCheck,
  Boxes,
  BrainCircuit,
  Check,
  ChevronRight,
  CircleAlert,
  CloudOff,
  Cpu,
  LoaderCircle,
  Play,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react'
import { BlockMath, InlineMath } from 'react-katex'
import { createLesson, createScene, requestFeedback, submitEvents, validateState } from './api'
import { MatrixPanel } from './components/MatrixPanel'
import { DEFAULT_LESSON, ONE_R_ONE_P_SCENE_JSON, THREE_R_ONE_P_LESSON, TWO_R_ONE_P_LESSON } from './defaultLesson'
import { defaultJointValues, formatNumber, forwardKinematics } from './kinematics'
import { compileScene } from './renderer/sceneCompiler'
import type {
  ActivityStep,
  InteractionEvent,
  LearnerFeedback,
  LessonResponse,
  RobotSpec,
  VariableSpec,
} from './types'

type ConnectionState = 'local' | 'connected' | 'checking' | 'verified' | 'mismatch'

const RobotScene = lazy(() =>
  import('./components/RobotScene').then((module) => ({ default: module.RobotScene })),
)

function variableOf(value: number | VariableSpec): VariableSpec | null {
  return typeof value === 'number' ? null : value
}

function nowId(prefix: string) {
  const suffix = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`
  return `${prefix}-${suffix}`
}

interface ParameterMeta {
  jointIndex: number
  jointType: 'revolute' | 'prismatic'
  spec: VariableSpec
}

function parameterMeta(robot: RobotSpec, parameterId?: string): ParameterMeta | null {
  if (!parameterId) return null
  for (const [jointIndex, joint] of robot.joints.entries()) {
    const spec = variableOf(joint.type === 'prismatic' ? joint.d : joint.theta)
    if (spec?.parameterId === parameterId) return { jointIndex, jointType: joint.type, spec }
  }
  return null
}

function parameterSymbol(meta: ParameterMeta): string {
  return `${meta.jointType === 'prismatic' ? 'd' : 'θ'}${meta.jointIndex + 1}`
}

function stepTitle(step: ActivityStep | null, meta: ParameterMeta | null): string {
  if (!step) return '学习反馈'
  if (step.type === 'explanation') return '解释你的观察'
  const action = step.type === 'prediction' ? '预测' : '操作'
  return `${action} ${meta ? parameterSymbol(meta) : '关节变量'}`
}

function buildLocalFeedback(events: InteractionEvent[], lesson: LessonResponse): LearnerFeedback {
  const expectedByParameter = new Map(
    lesson.robotSpec.joints.map((joint) => {
      const spec = variableOf(joint.type === 'prismatic' ? joint.d : joint.theta)!
      return [spec.parameterId, joint.type === 'prismatic' ? 'translate' : 'rotate']
    }),
  )
  const predictionEvents = events.filter((event) => event.type === 'prediction_submitted' && event.parameterId)
  const correctPredictions = predictionEvents.filter(
    (event) => expectedByParameter.get(event.parameterId!) === event.answer,
  ).length
  const interactionTargets = lesson.activitySpec.steps
    .filter((step) => step.type === 'interaction' && step.parameterId)
    .map((step) => step.parameterId!)
  const changed = new Set(events.filter((event) => event.type === 'parameter_changed').map((event) => event.parameterId))
  const explanation = [...events].reverse().find((event) => event.type === 'explanation_submitted')?.answer ?? ''
  const lower = explanation.toLowerCase()
  const needsRotation = lesson.robotSpec.joints.some((joint) => joint.type === 'revolute')
  const needsTranslation = lesson.robotSpec.joints.some((joint) => joint.type === 'prismatic')
  const hasRotation = lower.includes('rotate') || lower.includes('rotation') || lower.includes('旋转')
  const hasTranslation = lower.includes('translate') || lower.includes('translation') || lower.includes('平移')
  const explanationMatches = (!needsRotation || hasRotation) && (!needsTranslation || hasTranslation)
  const allPredictionsCorrect = predictionEvents.length > 0 && correctPredictions === predictionEvents.length
  const allInteractionsCompleted = interactionTargets.every((parameterId) => changed.has(parameterId))
  const mastery = allPredictionsCorrect && allInteractionsCompleted && explanationMatches ? 'demonstrated' : 'developing'
  return {
    mastery,
    summary:
      mastery === 'demonstrated'
        ? `你已经把 ${lesson.robotSpec.name} 的关节类型、DH 变量和运动形式连接起来。`
        : '你正在建立正确联系：θᵢ 绕 zᵢ₋₁ 旋转，dᵢ 沿 zᵢ₋₁ 平移。',
    evidence: [
      `${predictionEvents.length} 次预测中答对 ${correctPredictions} 次。`,
      explanationMatches ? '最终解释覆盖了当前机器人中的关节运动类型。' : '最终解释还需要说明关节的运动形式与对应轴。',
      `已操作 ${interactionTargets.filter((parameterId) => changed.has(parameterId)).length} / ${interactionTargets.length} 个目标变量。`,
    ],
    nextStep: `逐个改变 ${lesson.robotSpec.name} 的关节变量，并观察它们如何影响后续坐标系和末端位姿。`,
  }
}

export function App() {
  const [question, setQuestion] = useState('What is the difference between dᵢ and θᵢ in a DH table?')
  const [sceneJson, setSceneJson] = useState(ONE_R_ONE_P_SCENE_JSON)
  const [lesson, setLesson] = useState<LessonResponse>(DEFAULT_LESSON)
  const [jointValues, setJointValues] = useState<Record<string, number>>(
    defaultJointValues(DEFAULT_LESSON.robotSpec),
  )
  const [stage, setStage] = useState(0)
  const [prediction, setPrediction] = useState('')
  const [explanation, setExplanation] = useState('')
  const [events, setEvents] = useState<InteractionEvent[]>([])
  const [completedInteractions, setCompletedInteractions] = useState<Set<string>>(new Set())
  const [feedback, setFeedback] = useState<LearnerFeedback | null>(null)
  const [creating, setCreating] = useState(false)
  const [connection, setConnection] = useState<ConnectionState>('local')
  const [notice, setNotice] = useState('已加载经过验证的本地活动。连接后端后可进行双端数学核验。')
  const [recapPlaying, setRecapPlaying] = useState(false)

  const sessionId = useRef(nowId('session'))
  const eventSequence = useRef(0)
  const requestSequence = useRef(0)
  const committedValues = useRef<Record<string, number>>(jointValues)

  const learningSteps = lesson.activitySpec.steps
  const feedbackStage = learningSteps.length
  const activeStep = learningSteps[stage] ?? null
  const activeMeta = parameterMeta(lesson.robotSpec, activeStep?.parameterId)
  const activeParameterId = activeMeta?.spec.parameterId
  const activeParameter: 'theta' | 'd' = activeMeta?.jointType === 'revolute' ? 'theta' : 'd'
  const stageLabel = stepTitle(activeStep, activeMeta)
  const totalStages = feedbackStage + 1
  const stageItems = [
    ...learningSteps.map((step) => ({
      id: step.id,
      title: stepTitle(step, parameterMeta(lesson.robotSpec, step.parameterId)),
    })),
    { id: 'learning-feedback', title: '学习反馈' },
  ]
  const kinematics = useMemo(
    () => forwardKinematics(lesson.robotSpec, jointValues),
    [lesson.robotSpec, jointValues],
  )
  const compiledScene = useMemo(() => compileScene(lesson), [lesson])
  const genericTitle = `${lesson.robotSpec.joints.filter((joint) => joint.type === 'revolute').length}R + ${lesson.robotSpec.joints.filter((joint) => joint.type === 'prismatic').length}P`
  const traceProvider = lesson.agentTrace.calls.find((call) => call.provider !== 'deterministic')?.provider
  const dhRows = lesson.robotSpec.joints.map((joint, index) => {
    const thetaValue = variableOf(joint.theta)
    const dValue = variableOf(joint.d)
    const variable = joint.type === 'prismatic' ? dValue : thetaValue
    return {
      id: joint.id,
      label: `J${index + 1}`,
      type: joint.type === 'prismatic' ? 'P' : 'R',
      theta: thetaValue ? jointValues[thetaValue.parameterId] ?? thetaValue.default : typeof joint.theta === 'number' ? joint.theta : 0,
      d: dValue ? jointValues[dValue.parameterId] ?? dValue.default : typeof joint.d === 'number' ? joint.d : 0,
      a: joint.a,
      alpha: joint.alpha,
      active: variable?.parameterId === activeParameterId,
    }
  })

  function newEvent(
    event: Omit<InteractionEvent, 'eventId' | 'sequence' | 'clientTimestamp'>,
  ): InteractionEvent {
    eventSequence.current += 1
    return {
      ...event,
      eventId: nowId('evt'),
      sequence: eventSequence.current,
      clientTimestamp: new Date().toISOString(),
    }
  }

  function resetLearning(nextLesson: LessonResponse) {
    const values = defaultJointValues(nextLesson.robotSpec)
    setLesson(nextLesson)
    setJointValues(values)
    committedValues.current = values
    setStage(0)
    setPrediction('')
    setExplanation('')
    setEvents([])
    setCompletedInteractions(new Set())
    setFeedback(null)
    setRecapPlaying(false)
    eventSequence.current = 0
    requestSequence.current = 0
    sessionId.current = nowId('session')
  }

  async function handleCreateLesson() {
    if (question.trim().length < 3) return
    setCreating(true)
    setNotice('正在识别学习意图并验证活动…')
    try {
      const response = await createLesson(question.trim())
      resetLearning(response)
      setConnection('connected')
      setNotice(
        response.source === 'validated_fallback'
          ? '问题超出支持范围或 Agent 调用失败，已安全回退到 Canadarm d₁ / θ₂ 活动。'
          : response.source === 'generated_revised'
            ? 'Environment Agent 的首次提案被拒绝，修正后已通过确定性验证。'
            : '活动已通过 Schema、规则和运动学验证。',
      )
    } catch {
      resetLearning(DEFAULT_LESSON)
      setConnection('local')
      setNotice('后端暂不可用，已切换到本地验证活动；核心交互仍可完成。')
    } finally {
      setCreating(false)
    }
  }

  async function handleLoadSceneJson() {
    setCreating(true)
    try {
      resetLearning(await createScene(JSON.parse(sceneJson)))
      setConnection('connected')
      setNotice('JSON 场景已通过 Schema、DH 运动学和渲染契约验证。')
    } catch (error) {
      setConnection('local')
      setNotice(`JSON 场景未加载：${error instanceof Error ? error.message : '格式或后端错误'}`)
    } finally {
      setCreating(false)
    }
  }

  function submitPrediction() {
    if (!prediction || !activeStep?.parameterId) return
    const event = newEvent({
      type: 'prediction_submitted',
      stepId: activeStep.id,
      parameterId: activeStep.parameterId,
      answer: prediction,
    })
    setEvents((current) => [...current, event])
    setStage((current) => Math.min(current + 1, feedbackStage))
    setPrediction('')
  }

  function updateJoint(parameterId: string, value: number) {
    setJointValues((current) => ({ ...current, [parameterId]: value }))
  }

  async function verifyCurrentState(values: Record<string, number>) {
    requestSequence.current += 1
    const sequence = requestSequence.current
    setConnection('checking')
    try {
      const clientKinematics = forwardKinematics(lesson.robotSpec, values)
      const result = await validateState(
        lesson.lessonId,
        sequence,
        values,
        clientKinematics.endEffector,
      )
      if (result.requestSequence !== requestSequence.current) return
      setConnection(result.valid ? 'verified' : 'mismatch')
      setNotice(
        result.valid
          ? '前端与后端的末端位姿一致，误差低于 10⁻⁶。'
          : '检测到前后端运动学结果不一致，请检查实现。',
      )
    } catch {
      setConnection('local')
      setNotice('后端核验暂不可用；当前由本地确定性引擎计算。')
    }
  }

  function commitInteraction(parameterId: string, stepId: string) {
    const previous = committedValues.current[parameterId]
    const current = jointValues[parameterId]
    if (previous === current) return false
    const event = newEvent({
      type: 'parameter_changed',
      stepId,
      parameterId,
      from: previous,
      to: current,
    })
    committedValues.current = { ...committedValues.current, [parameterId]: current }
    setEvents((existing) => [...existing, event])
    setCompletedInteractions((existing) => new Set(existing).add(parameterId))
    void verifyCurrentState(jointValues)
    return true
  }

  function continueInteraction() {
    if (!activeStep?.parameterId || !activeMeta) return
    const recorded = commitInteraction(activeStep.parameterId, activeStep.id)
    if (recorded || completedInteractions.has(activeStep.parameterId)) {
      setStage((current) => Math.min(current + 1, feedbackStage))
    }
  }

  async function submitExplanation() {
    if (explanation.trim().length < 12 || !activeStep) return
    const event = newEvent({
      type: 'explanation_submitted',
      stepId: activeStep.id,
      answer: explanation.trim(),
    })
    const finalEvents = [...events, event]
    setEvents(finalEvents)
    if (stage < learningSteps.length - 1) {
      setStage((current) => current + 1)
      setExplanation('')
      return
    }
    setStage(feedbackStage)
    setNotice('正在根据你的预测、操作和解释生成反馈…')
    try {
      await submitEvents(lesson.lessonId, sessionId.current, finalEvents)
      const response = await requestFeedback(lesson.lessonId, sessionId.current)
      setFeedback(response)
      setConnection('connected')
      setNotice('反馈只引用本次活动中实际记录的学习证据。')
    } catch {
      setFeedback(buildLocalFeedback(finalEvents, lesson))
      setConnection('local')
      setNotice('使用本地规则生成反馈；连接后端后可启用服务端反馈。')
    }
  }

  function restartActivity() {
    resetLearning(lesson)
    setNotice('活动已重置。先预测，再操作。')
  }

  const activeInteractionDone = activeMeta
    ? completedInteractions.has(activeMeta.spec.parameterId) ||
      jointValues[activeMeta.spec.parameterId] !== activeMeta.spec.default
    : false

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="AxisLab home">
          <span className="brand-mark"><Boxes size={21} /></span>
          <span>
            <strong>AxisLab</strong>
            <small>VERIFIED ROBOTICS LEARNING</small>
          </span>
        </a>
        <div className="top-status">
          <span className={`status-pill ${connection}`}>
            {connection === 'checking' ? <LoaderCircle size={14} className="spin" /> : connection === 'verified' ? <BadgeCheck size={14} /> : connection === 'mismatch' ? <CircleAlert size={14} /> : connection === 'local' ? <CloudOff size={14} /> : <Check size={14} />}
            {connection === 'verified' ? 'Math verified' : connection === 'checking' ? 'Checking' : connection === 'mismatch' ? 'Mismatch' : connection === 'local' ? 'Local fallback' : 'API connected'}
          </span>
          <span className="convention-pill">STANDARD DH</span>
        </div>
      </header>

      <main id="top">
        <section className="hero-strip">
          <div>
            <span className="eyebrow">LEARNING OBJECTIVE</span>
            <h1>看见 <InlineMath math="\theta" /> 与 <InlineMath math="d" /> 如何驱动真实运动</h1>
            <p>{lesson.lessonSpec.learningGoal}</p>
          </div>
          <div className="progress-wrap">
            <span>学习进度</span>
            <strong>{Math.min(stage + 1, totalStages)} / {totalStages}</strong>
            <div className="progress-track"><i style={{ width: `${(Math.min(stage + 1, totalStages) / totalStages) * 100}%` }} /></div>
          </div>
        </section>

        <details className="agent-trace-details">
          <summary><BrainCircuit size={15} />查看课程生成与验证记录</summary>
          <section className="agent-rail" aria-label="Agent trace">
            {lesson.agentTrace.calls.map((call, index) => {
              const Icon = call.agent === 'pedagogy' ? BrainCircuit : call.agent === 'environment' ? Boxes : BadgeCheck
              const failed = call.status === 'rejected' || call.status === 'provider_error'
              return (
                <div className="agent-item" key={`${call.agent}-${index}`} title={`${call.provider} · ${call.model}`}>
                  <span className="agent-icon"><Icon size={17} /></span>
                  <span>
                    <strong>{call.agent === 'pedagogy' ? 'Pedagogy' : call.agent === 'environment' ? 'Environment' : 'Verification'}</strong>
                    <small>{call.status.replace(/_/g, ' ')} · a{call.attempt} · {call.latencyMs}ms</small>
                  </span>
                  {failed ? <CircleAlert size={14} /> : <Check size={14} className="agent-check" />}
                </div>
              )
            })}
            <div className="trace-label">
              {lesson.source === 'validated_fallback'
                ? 'VALIDATED FALLBACK'
                : lesson.source === 'generated_revised'
                  ? `${traceProvider ?? 'QWEN'} · REVISED TRACE`
                  : lesson.source === 'generated'
                    ? `${traceProvider ?? 'QWEN'} · LIVE TRACE`
                    : lesson.source === 'validated_json'
                      ? 'VALIDATED JSON TRACE'
                      : 'TEMPLATE TRACE'}
            </div>
          </section>
        </details>

        <section className="workspace-grid">
          <aside className="learning-panel panel">
            <div className="question-box">
              <label htmlFor="question">你的机器人学问题</label>
              <textarea
                id="question"
                rows={3}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
              <button className="primary-button" onClick={handleCreateLesson} disabled={creating || question.trim().length < 3}>
                {creating ? <LoaderCircle className="spin" size={17} /> : <Sparkles size={17} />}
                {creating ? '正在验证…' : '生成验证实验'}
              </button>
              <div className="prompt-examples" aria-label="问题示例">
                <button type="button" onClick={() => setQuestion('请生成一个 1R+3P 串联机械臂，并解释每个关节如何影响末端位姿。')}>1R + 3P</button>
                <button type="button" onClick={() => setQuestion('比较标准 DH 中旋转关节 θ 和移动关节 d 的运动差异。')}>比较 R / P</button>
              </div>
              <details className="advanced-tools">
                <summary>高级实验与 JSON 工具</summary>
                <div className="advanced-actions">
                  <button className="secondary-button" type="button" onClick={() => {
                    resetLearning(TWO_R_ONE_P_LESSON)
                    setConnection('local')
                    setNotice('已加载本地验证的 2R+1P 串联机械臂示例。')
                  }}>2R + 1P 示例</button>
                  <button className="secondary-button" type="button" onClick={() => {
                    resetLearning(THREE_R_ONE_P_LESSON)
                    setConnection('local')
                    setNotice('已加载完全由 JSON/DH 参数生成的 3R+1P 串联机械臂。')
                  }}>3R + 1P 示例</button>
                </div>
                <label htmlFor="scene-json">直接加载 Scene JSON</label>
                <textarea id="scene-json" rows={8} value={sceneJson} onChange={(event) => setSceneJson(event.target.value)} />
                <button className="secondary-button" type="button" onClick={handleLoadSceneJson} disabled={creating}>从 JSON 生成机械臂</button>
              </details>
            </div>

            <div className="step-nav" aria-label="Learning steps">
              {stageItems.map((item, index) => (
                <div className={`step-dot ${index === stage ? 'active' : ''} ${index < stage ? 'done' : ''}`} key={item.id} title={item.title}>
                  {index < stage ? <Check size={12} /> : index + 1}
                </div>
              ))}
            </div>

            <div className="task-card">
              <span className="task-number">STEP {stage + 1}</span>
              <h2>{stageLabel}</h2>

              {activeStep?.type === 'prediction' && activeMeta && (
                <div className="prediction-task">
                  <p>{activeStep.instruction ?? `改变 ${parameterSymbol(activeMeta)} 时，机器人会发生什么？`}</p>
                  <div className="answer-options">
                    {[
                      ['rotate', '绕关节轴旋转'],
                      ['translate', '沿关节轴平移'],
                      ['no_change', '不会发生变化'],
                    ].map(([value, label]) => (
                      <label className={prediction === value ? 'selected' : ''} key={value}>
                        <input type="radio" name="prediction" value={value} checked={prediction === value} onChange={() => setPrediction(value)} />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                  <button className="task-button" disabled={!prediction} onClick={submitPrediction}>
                    锁定预测 <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {activeStep?.type === 'interaction' && activeMeta && (
                <ParameterTask
                  symbol={parameterSymbol(activeMeta)}
                  value={jointValues[activeMeta.spec.parameterId] ?? activeMeta.spec.default}
                  spec={activeMeta.spec}
                  hint={activeMeta.jointType === 'prismatic'
                    ? `观察 ${parameterSymbol(activeMeta)} 如何沿 z${activeMeta.jointIndex} 平移后续关节链。`
                    : `观察 ${parameterSymbol(activeMeta)} 如何绕 z${activeMeta.jointIndex} 旋转后续关节链。`}
                  done={activeInteractionDone}
                  onChange={(value) => updateJoint(activeMeta.spec.parameterId, value)}
                  onCommit={() => commitInteraction(activeMeta.spec.parameterId, activeStep.id)}
                  onContinue={continueInteraction}
                />
              )}

              {activeStep?.type === 'explanation' && (
                <div className="explanation-task">
                  <p>{activeStep.prompt ?? '用自己的话解释关节变量、运动形式和对应轴。'}</p>
                  <textarea
                    rows={6}
                    value={explanation}
                    onChange={(event) => setExplanation(event.target.value)}
                    placeholder="请结合刚才的预测、操作和末端位姿变化作答。"
                  />
                  <div className="text-count">{explanation.trim().length} / 12 最少字符</div>
                  <button className="task-button" disabled={explanation.trim().length < 12} onClick={submitExplanation}>
                    提交解释 <Send size={15} />
                  </button>
                </div>
              )}

              {stage === feedbackStage && (
                <div className="feedback-card">
                  {feedback ? (
                    <>
                      <span className={`mastery ${feedback.mastery}`}>{feedback.mastery === 'demonstrated' ? '理解已展示' : '正在形成理解'}</span>
                      <p className="feedback-summary">{feedback.summary}</p>
                      <ul>{feedback.evidence.map((item) => <li key={item}>{item}</li>)}</ul>
                      <div className="next-step"><Sparkles size={15} /><span><strong>下一步</strong>{feedback.nextStep}</span></div>
                      <button className="secondary-button" onClick={() => setRecapPlaying((playing) => !playing)}>
                        <Play size={15} />{recapPlaying ? '暂停公式回顾' : '播放公式回顾'}
                      </button>
                      {recapPlaying && (
                        <div className="formula-recap" aria-label="theta and d formula recap">
                          <strong>STANDARD DH · VISUAL RECAP</strong>
                          <div className="recap-lane theta"><i /><span><InlineMath math="\theta_i" /> 绕 <InlineMath math="z_{i-1}" /> 旋转</span></div>
                          <div className="recap-lane distance"><i /><span><InlineMath math="d_i" /> 沿 <InlineMath math="z_{i-1}" /> 平移</span></div>
                        </div>
                      )}
                      <button className="secondary-button" onClick={restartActivity}><RotateCcw size={15} />重新体验</button>
                    </>
                  ) : (
                    <div className="feedback-loading"><LoaderCircle className="spin" /><p>正在分析本次学习证据…</p></div>
                  )}
                </div>
              )}
            </div>

            <div className="system-notice">
              <Cpu size={16} />
              <span>{notice}</span>
            </div>
          </aside>

          <section className="visual-panel panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">INTERACTIVE ROBOT</span>
                <h2>{lesson.robotSpec.name} · {genericTitle}</h2>
              </div>
              {activeMeta && <span className={`focus-chip ${activeParameter}`}>
                {parameterSymbol(activeMeta)} · {activeMeta.jointType.toUpperCase()}
              </span>}
            </div>
            <Suspense fallback={<div className="scene-shell scene-loading"><LoaderCircle className="spin" /><span>正在加载 3D 场景…</span></div>}>
              <RobotScene
                scene={compiledScene}
                jointValues={jointValues}
                activeParameterId={activeParameterId}
                onJointChange={updateJoint}
              />
            </Suspense>
            <div className="pose-strip">
              <span><small>x</small><strong>{formatNumber(kinematics.endEffector[0][3])} m</strong></span>
              <span><small>y</small><strong>{formatNumber(kinematics.endEffector[1][3])} m</strong></span>
              <span><small>z</small><strong>{formatNumber(kinematics.endEffector[2][3])} m</strong></span>
              <span className="pose-label">END-EFFECTOR POSITION</span>
            </div>
            <div className="observation-card">
              <span>观察提示</span>
              <p>{activeMeta
                ? activeMeta.jointType === 'revolute'
                  ? `${parameterSymbol(activeMeta)} 绕 z${activeMeta.jointIndex} 旋转，并影响其后的所有连杆。`
                  : `${parameterSymbol(activeMeta)} 沿 z${activeMeta.jointIndex} 平移，后续关节链会随之移动。`
                : '观察每个关节变量如何改变后续坐标系与末端位姿。'}</p>
            </div>
          </section>

          <aside className="math-panel panel">
            <section className="dh-section">
              <div className="section-heading compact">
                <div>
                  <span className="eyebrow">STANDARD DH</span>
                  <h2>参数表</h2>
                </div>
                <span className="unit-note">rad · m</span>
              </div>
              <div className="dh-table" role="table">
                <div className="dh-row header" role="row"><span>Joint</span><span>θ</span><span>d</span><span>a</span><span>α</span></div>
                {dhRows.map((row) => (
                  <div className={`dh-row ${row.active ? `active ${activeParameter}` : ''}`} role="row" key={row.id}>
                    <span><b>{row.label}</b><small>{row.type}</small></span><span className={row.type === 'R' ? 'variable' : ''}>{formatNumber(row.theta)}</span><span className={row.type === 'P' ? 'variable' : ''}>{formatNumber(row.d)}</span><span>{formatNumber(row.a)}</span><span>{formatNumber(row.alpha)}</span>
                  </div>
                ))}
              </div>
              <div className="axis-rule">
                <BlockMath math={'\\theta_i:\\;\\text{rotate about }z_{i-1}\\qquad d_i:\\;\\text{translate along }z_{i-1}'} />
              </div>
            </section>
              <MatrixPanel
                local={kinematics.local}
                total={kinematics.endEffector}
                joints={lesson.robotSpec.joints}
                activeParameterId={activeParameterId}
              />
          </aside>
        </section>
      </main>
    </div>
  )
}

interface ParameterTaskProps {
  symbol: string
  value: number
  spec: VariableSpec
  hint: string
  done: boolean
  onChange: (value: number) => void
  onCommit: () => void
  onContinue: () => void
}

function ParameterTask({ symbol, value, spec, hint, done, onChange, onCommit, onContinue }: ParameterTaskProps) {
  const step = spec.unit === 'rad' ? 0.01 : 0.005
  return (
    <div className="parameter-task">
      <p>{hint}</p>
      <div className="slider-readout">
        <span>{symbol}</span>
        <input
          aria-label={`${symbol} numeric value in ${spec.unit}`}
          className="parameter-number"
          type="number"
          min={spec.min}
          max={spec.max}
          step={step}
          value={value}
          onChange={(event) => {
            const nextValue = Number(event.currentTarget.value)
            if (Number.isFinite(nextValue)) onChange(Math.min(spec.max, Math.max(spec.min, nextValue)))
          }}
          onBlur={onCommit}
        />
        <small>{spec.unit}</small>
      </div>
      <input
        aria-label={`${symbol} value in ${spec.unit}`}
        className="parameter-slider"
        type="range"
        min={spec.min}
        max={spec.max}
        step={step}
        value={value}
        onInput={(event) => onChange(Number(event.currentTarget.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
      <div className="range-labels"><span>{spec.min.toFixed(2)}</span><span>{spec.max.toFixed(2)}</span></div>
      <button className="task-button" disabled={!done} onClick={onContinue}>
        记录观察 <ChevronRight size={16} />
      </button>
    </div>
  )
}
