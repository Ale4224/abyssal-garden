import { memo, useEffect, useRef } from 'react'
import { Icon } from './ui'

// The bell and the moving strands share a 320 × 400 coordinate frame.
// Each strand follows the swimming stroke with increasing delay down its length.
const threads = [
  [22, 109, -1, 192, 68, 0],
  [42, 102, -1, 255, 43, 1.65],
  [55, 104, -1, 229, 27, 4.7],
  [84, 92, -1, 274, 23, 3.2],
  [182, 95, 1, 230, 29, 1.8],
  [206, 100, 1, 254, 53, 5.2],
  [229, 98, 1, 198, 76, 0.6],
  [215, 96, 1, 232, 66, 3.4],
]
const pi2 = 2 * Math.PI
const samples = 45

function tendrils(ctx: CanvasRenderingContext2D, t: number, flow: number, golden: boolean) {
  const pulse = (t / 4.8) % 1
  const shimmer = Math.pow(0.5 + 0.5 * Math.cos(pi2 * (pulse - 0.25)), 3)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const color = ctx.createLinearGradient(0, 100, 0, 400)
  color.addColorStop(0, golden ? '#fff4aa' : '#ffb796')
  color.addColorStop(0.47, golden ? '#ffc878' : '#f790db')
  color.addColorStop(0.8, golden ? '#fce4b5' : '#b394ff')
  color.addColorStop(1, '#73dfff')
  threads.forEach(([ax, ay, side, length, bow, phase], index) => {
    const light = (t * 0.32 + index * 0.412) % 1
    let x = ax,
      y = ay,
      glintX = ax,
      glintY = ay
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    // Integrate a tangent so the free tip can turn and curl without stretching the strand.
    for (let i = 1; i <= samples; i++) {
      const u = i / samples
      const curl = Math.sin(u * 10.4 - 2.55 * t + phase)
      const current = Math.sin(u * 6.2 - 1.6 * t + phase * 0.21)
      const bend = side * (0.56 + 0.004 * bow) * Math.cos(3.92 * u - 0.22) * Math.exp(-u * 0.73)
      const heading =
        bend +
        0.31 * u +
        0.27 * current +
        0.56 * u * curl +
        u * flow * 0.36 +
        0.64 * u * u * Math.sin(16 * u - t * 2 + phase) +
        0.17 * Math.sin((pulse - u * 0.54) * pi2)
      const step = (length / samples) * 1.14
      x += Math.sin(heading) * step
      y += Math.cos(heading) * step
      ctx.lineTo(x, y)
      if (i === Math.max(1, Math.round(light * samples))) {
        glintX = x
        glintY = y
      }
    }
    const alpha = 0.39 + 0.17 * Math.sin(phase + t * 1.27) + 0.14 * shimmer
    ctx.strokeStyle = color
    ctx.lineWidth = 4
    ctx.globalAlpha = alpha * 0.15
    ctx.stroke()
    ctx.lineWidth = index % 3 === 0 ? 1.35 : 0.95
    ctx.globalAlpha = alpha
    ctx.stroke()
    ctx.globalAlpha = Math.sin(light * Math.PI) * 0.86
    ctx.fillStyle = golden ? '#fff7b5' : '#fff4ff'
    ctx.beginPath()
    ctx.arc(glintX, glintY, 1.55, 0, pi2)
    ctx.fill()
    ctx.globalAlpha = alpha * 0.3
    ctx.beginPath()
    ctx.arc(glintX, glintY, 3.8, 0, pi2)
    ctx.fill()
  })
  // Sparkling plankton carried outward by water displaced under the bell.
  for (let i = 0; i < 32; i++) {
    const u = (t * 0.215 + i * 0.38196) % 1
    const a = pi2 * (i * 0.23513 + u * 0.175)
    const x = 126 + Math.sin(a) * (103 + u * 134) + flow * 24 * u
    const y = 108 + u * 189 + Math.cos(a) * (41 + u * 36)
    const r = (0.8 + (i % 5) * 0.32) * (1 - u * 0.48)
    ctx.globalAlpha = Math.sin(u * Math.PI) * (0.5 + 0.49 * Math.sin(i + t * 2.7))
    ctx.fillStyle = i % 3 ? '#ffc1ec' : '#ffda82'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, pi2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

export const Medusa = memo(function Medusa({ still, golden }: { still: boolean; golden: boolean }) {
  const field = useRef<HTMLCanvasElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (still) return
    const canvas = field.current!,
      node = body.current!
    const ctx = canvas.getContext('2d')!
    const button = node.parentElement!
    let target = 0,
      lean = 0,
      last = 0,
      frameId = 0
    function aim(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      const box = button.getBoundingClientRect()
      target = Math.min(1, Math.max(-1, (2 * (event.clientX - box.x)) / box.width - 1))
    }
    function release() {
      target = 0
    }
    function draw(ms: number) {
      frameId = requestAnimationFrame(draw)
      if (ms - last < 1000 / 40) return
      const t = ms * 0.001
      lean += (target - lean) * (1 - Math.exp(-0.004 * (ms - last)))
      last = ms
      const phase = (t * pi2) / 4.8
      // A quick lift followed by a much slower settling drift.
      const rise = Math.sin(phase) + 0.24 * Math.sin(phase * 2)
      const x = 3.3 * Math.sin(t * 0.83) + lean * 3.4
      const y = -2.95 * rise + 0.94 * Math.sin(t * 0.49)
      const roll = 3.4 * Math.sin(t * 0.83 + 0.9) + 1.2 * Math.sin(phase) - lean * 5
      node.style.transform = 'translate(' + x + '%, ' + y + '%) rotate(' + roll + 'deg)'
      ctx.clearRect(-160, -60, 640, 520)
      tendrils(ctx, t, lean, golden)
    }
    const observer = new ResizeObserver(() => {
      const d = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(canvas.offsetWidth * d)
      canvas.height = Math.round(canvas.offsetHeight * d)
      ctx.setTransform(
        canvas.width / 640,
        0,
        0,
        canvas.height / 520,
        canvas.width * 0.25,
        (canvas.height * 60) / 520,
      )
    })
    observer.observe(canvas)
    button.addEventListener('pointermove', aim)
    button.addEventListener('pointerleave', release)
    frameId = requestAnimationFrame(draw)
    return () => {
      node.style.transform = ''
      cancelAnimationFrame(frameId)
      observer.disconnect()
      button.removeEventListener('pointermove', aim)
      button.removeEventListener('pointerleave', release)
    }
  }, [still, golden])
  return (
    <span className="medusa" ref={body} aria-hidden>
      {!still && <canvas ref={field} />}
      <Icon n="jelly" />
      {!still && (
        <>
          <i className="heartLight" />
          <i className="starlight" />
          <i className="starlight" />
          <i className="starlight" />
        </>
      )}
    </span>
  )
})
