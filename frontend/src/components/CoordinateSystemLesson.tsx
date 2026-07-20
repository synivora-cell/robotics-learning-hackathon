import { Html, Line, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import type { CoordinateSystemKind } from '../coordinateRouting'

interface CoordinateSystemLessonProps {
  initialKind: CoordinateSystemKind
  onClose: () => void
}

type Point = [number, number, number]

const DEG = Math.PI / 180

const COPY: Record<CoordinateSystemKind, {
  title: string
  subtitle: string
  formula: string
  inverse: string
  insight: string
}> = {
  cartesian: {
    title: 'Cartesian coordinates',
    subtitle: 'Three independent signed distances along mutually perpendicular axes.',
    formula: 'P = (x, y, z)',
    inverse: 'x = Pₓ,  y = Pᵧ,  z = P_z',
    insight: 'Changing one coordinate moves P parallel to exactly one fixed axis.',
  },
  cylindrical: {
    title: 'Cylindrical coordinates',
    subtitle: 'A radial distance and azimuth locate the projection; height then lifts P.',
    formula: 'x = ρ cos θ,  y = ρ sin θ,  z = z',
    inverse: 'ρ = √(x²+y²),  θ = atan2(y,x)',
    insight: 'At ρ = 0 the azimuth θ is undefined: every angle describes the same axis point.',
  },
  spherical: {
    title: 'Spherical coordinates',
    subtitle: 'Radius r, inclination β from +z, and azimuth γ around +z locate P.',
    formula: 'x = r sin β cos γ,  y = r sin β sin γ,  z = r cos β',
    inverse: 'r = √(x²+y²+z²),  β = acos(z/r),  γ = atan2(y,x)',
    insight: 'At the poles (sin β = 0), azimuth γ is undefined. This is a coordinate singularity.',
  },
}

const QUESTIONS: Record<CoordinateSystemKind, string[]> = {
  cartesian: [
    'If only x changes, what straight-line path does P follow?',
    'Why can x, y, and z be adjusted independently?',
    'Which signed distances place P in each octant?',
  ],
  cylindrical: [
    'With ρ fixed, what curve does changing θ trace?',
    'How does z move P without changing its xy projection?',
    'Why is θ undefined when ρ = 0?',
  ],
  spherical: [
    'With r fixed, on which surface must P remain?',
    'How do β and γ move P in different directions?',
    'Why is γ undefined at the north and south poles?',
  ],
}

function arcPoints(radius: number, start: number, end: number, plane: 'xy' | 'inclination', azimuth = 0): Point[] {
  const count = 40
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = start + (end - start) * index / count
    if (plane === 'xy') return [radius * Math.cos(angle), radius * Math.sin(angle), 0]
    return [
      radius * Math.sin(angle) * Math.cos(azimuth),
      radius * Math.sin(angle) * Math.sin(azimuth),
      radius * Math.cos(angle),
    ]
  })
}

function CoordinateScene({ kind, values }: { kind: CoordinateSystemKind; values: Record<string, number> }) {
  const geometry = useMemo(() => {
    if (kind === 'cartesian') {
      const point: Point = [values.x, values.y, values.z]
      return { point, projection: [values.x, values.y, 0] as Point, radial: [values.x, 0, 0] as Point }
    }
    if (kind === 'cylindrical') {
      const theta = values.theta * DEG
      const projection: Point = [values.rho * Math.cos(theta), values.rho * Math.sin(theta), 0]
      return { point: [projection[0], projection[1], values.z] as Point, projection, radial: projection }
    }
    const beta = values.beta * DEG
    const gamma = values.gamma * DEG
    const point: Point = [
      values.r * Math.sin(beta) * Math.cos(gamma),
      values.r * Math.sin(beta) * Math.sin(gamma),
      values.r * Math.cos(beta),
    ]
    return {
      point,
      projection: [point[0], point[1], 0] as Point,
      radial: [point[0], point[1], 0] as Point,
    }
  }, [kind, values])

  const theta = (kind === 'cylindrical' ? values.theta : values.gamma) * DEG
  const beta = values.beta * DEG
  const radius = kind === 'cylindrical' ? values.rho : kind === 'spherical' ? values.r : 0

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[5, 7, 8]} intensity={1.5} />
      <gridHelper args={[10, 20, '#d6deeb', '#e8edf5']} rotation={[Math.PI / 2, 0, 0]} />
      <axesHelper args={[4.5]} />
      <Line points={[[0, 0, 0], geometry.point]} color="#f97316" lineWidth={4} />

      {kind === 'cartesian' && <>
        <Line points={[[0, 0, 0], geometry.radial]} color="#ef4444" lineWidth={5} />
        <Line points={[geometry.radial, geometry.projection]} color="#22c55e" lineWidth={5} />
        <Line points={[geometry.projection, geometry.point]} color="#3b82f6" lineWidth={5} />
      </>}

      {kind === 'cylindrical' && <>
        <Line points={arcPoints(Math.max(.45, radius), 0, Math.PI * 2, 'xy')} color="#94a3b8" lineWidth={1} />
        <Line points={[[0, 0, 0], geometry.projection]} color="#16a34a" lineWidth={5} />
        <Line points={[geometry.projection, geometry.point]} color="#2563eb" lineWidth={5} />
        <Line points={arcPoints(Math.min(.75, radius), 0, theta, 'xy')} color="#f97316" lineWidth={3} />
      </>}

      {kind === 'spherical' && <>
        <mesh>
          <sphereGeometry args={[values.r, 24, 16]} />
          <meshBasicMaterial color="#93c5fd" wireframe transparent opacity={0.22} />
        </mesh>
        <Line points={[[0, 0, 0], geometry.projection]} color="#64748b" lineWidth={2} dashed />
        <Line points={[geometry.projection, geometry.point]} color="#2563eb" lineWidth={2} dashed />
        <Line points={arcPoints(Math.min(.75, radius), 0, theta, 'xy')} color="#f97316" lineWidth={3} />
        <Line points={arcPoints(Math.min(1.05, radius), 0, beta, 'inclination', theta)} color="#16a34a" lineWidth={3} />
      </>}

      <mesh position={geometry.point}>
        <sphereGeometry args={[0.11, 24, 24]} />
        <meshStandardMaterial color="#7c3aed" />
      </mesh>
      <Html position={geometry.point} center distanceFactor={9}>
        <span className="coordinate-point-label">P</span>
      </Html>
      <Html position={[4.7, 0, 0]} center><span className="coordinate-axis x">x</span></Html>
      <Html position={[0, 4.7, 0]} center><span className="coordinate-axis y">y</span></Html>
      <Html position={[0, 0, 4.7]} center><span className="coordinate-axis z">z</span></Html>
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={5} maxDistance={15} />
    </>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (value: number) => void
}

function Slider({ label, value, min, max, step = .05, unit = '', onChange }: SliderProps) {
  return <label className="coordinate-control">
    <span><strong>{label}</strong><output>{value.toFixed(step < 1 ? 2 : 0)}{unit}</output></span>
    <input type="range" value={value} min={min} max={max} step={step} onChange={(event) => onChange(Number(event.target.value))} />
  </label>
}

export function CoordinateSystemLesson({ initialKind, onClose }: CoordinateSystemLessonProps) {
  const [kind, setKind] = useState(initialKind)
  const [values, setValues] = useState<Record<string, number>>({ x: 2.2, y: 1.5, z: 2, rho: 2.5, theta: 40, r: 3, beta: 48, gamma: 38 })
  const copy = COPY[kind]
  const update = (key: string, value: number) => setValues((current) => ({ ...current, [key]: value }))

  return <section className="workspace-grid coordinate-workspace" aria-label={`${copy.title} interactive lesson`}>
    <aside className="learning-panel panel coordinate-learning-panel">
      <div className="question-box">
        <label>Coordinate-system library</label>
        <nav className="coordinate-tabs" aria-label="Coordinate system">
          {(['cartesian', 'cylindrical', 'spherical'] as CoordinateSystemKind[]).map((item) =>
            <button type="button" key={item} className={kind === item ? 'active' : ''} onClick={() => setKind(item)}>{item}</button>,
          )}
        </nav>
        <button type="button" className="secondary-button coordinate-return" onClick={onClose}>Ask another robotics question</button>
      </div>

      <div className="task-card coordinate-question-card">
        <span className="task-number">GUIDED INQUIRY</span>
        <h2>Questions to investigate</h2>
        <ol>{QUESTIONS[kind].map((question) => <li key={question}>{question}</li>)}</ol>
      </div>

      <div className="coordinate-controls">
        {kind === 'cartesian' && <>
          <Slider label="x" value={values.x} min={-3.5} max={3.5} onChange={(value) => update('x', value)} />
          <Slider label="y" value={values.y} min={-3.5} max={3.5} onChange={(value) => update('y', value)} />
          <Slider label="z" value={values.z} min={-3.5} max={3.5} onChange={(value) => update('z', value)} />
        </>}
        {kind === 'cylindrical' && <>
          <Slider label="ρ · radial distance" value={values.rho} min={0} max={3.5} onChange={(value) => update('rho', value)} />
          <Slider label="θ · azimuth" value={values.theta} min={-180} max={180} step={1} unit="°" onChange={(value) => update('theta', value)} />
          <Slider label="z · height" value={values.z} min={-3.5} max={3.5} onChange={(value) => update('z', value)} />
        </>}
        {kind === 'spherical' && <>
          <Slider label="r · radius" value={values.r} min={.3} max={3.5} onChange={(value) => update('r', value)} />
          <Slider label="β · inclination" value={values.beta} min={0} max={180} step={1} unit="°" onChange={(value) => update('beta', value)} />
          <Slider label="γ · azimuth" value={values.gamma} min={-180} max={180} step={1} unit="°" onChange={(value) => update('gamma', value)} />
        </>}
      </div>
      <div className="system-notice">Each preset is allow-listed and uses deterministic coordinate transforms.</div>
    </aside>

    <section className="visual-panel panel coordinate-visual-panel">
      <div className="section-heading">
        <div><span className="eyebrow">INTERACTIVE COORDINATE MODEL</span><h2>{copy.title}</h2></div>
        <span className="focus-chip">LIVE</span>
      </div>
      <div className="coordinate-viewer">
        <Canvas camera={{ position: [6.5, 6.5, 5.5], fov: 42 }}>
          <CoordinateScene kind={kind} values={values} />
        </Canvas>
        <span className="coordinate-view-hint">Drag to rotate · Scroll to zoom</span>
      </div>
      <div className="observation-card"><span>OBSERVATION</span><p>{copy.subtitle}</p></div>
    </section>

    <aside className="math-panel panel coordinate-math-panel">
      <section className="dh-section">
        <div className="section-heading compact"><div><span className="eyebrow">COORDINATE TRANSFORM</span><h2>Forward and inverse maps</h2></div></div>
        <article className="coordinate-formula"><span>FORWARD MAP</span><strong>{copy.formula}</strong></article>
        <article className="coordinate-formula"><span>INVERSE MAP</span><strong>{copy.inverse}</strong></article>
      </section>
      <section className="matrix-section coordinate-explanation">
        <div className="section-heading compact"><div><span className="eyebrow">GEOMETRIC MEANING</span><h2>How to read the model</h2></div></div>
        <article className="coordinate-insight"><span>KEY OBSERVATION</span><p>{copy.insight}</p></article>
        <ol className="coordinate-steps">
          <li>Change one slider and predict the path of P.</li>
          <li>Use the colored decomposition to identify each parameter's geometric role.</li>
          <li>Rotate the view and verify that coordinates stay tied to the fixed x, y, z frame.</li>
        </ol>
      </section>
    </aside>
  </section>
}
