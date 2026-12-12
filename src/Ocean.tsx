import { memo, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Pointer, Waves, Sparkles, Check, ChevronRight } from 'lucide-react'
import { Icon, src, type UI, Drop } from './ui'
import { BIOMES, tap, fmt, income, tapValue, resolvePulse, PULSE_INTERVAL } from './game'
import { playSound } from './audio'
import { Medusa } from './Medusa'
import { gather, surge } from './rewards'
import { drawWildlife } from './wildlife'
import { drawSunlight } from './sunlight'

// A depth field of plankton, refracting bubbles and blinking spicules.
const Water = memo(function Water({ still, biome }: { still: boolean; biome: number }) {
  const field = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = field.current!
    const ctx = canvas.getContext('2d')!
    let w = 0,
      h = 0,
      raf = 0,
      last = 0
    const born = performance.now()
    const dots = Array.from({ length: 185 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      phase: Math.random() * 6.28,
      speed: 3 + Math.random() * 15,
      r: i < 24 ? 2 + Math.random() ** 2 * 9 : Math.random() ** 2 * 2 + 0.45,
    }))
    function frame(ms: number) {
      if (!still) raf = requestAnimationFrame(frame)
      if (ms - last < 32 && last > 0) return
      last = ms
      const t = still ? 0 : Math.max(0, ms - born) * 0.001
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = 1
      drawSunlight(ctx, w, h, t, biome)
      // Small schools swim at different depths. The tail angle leads the body.
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#001639'
      const schoolScale = Math.min(w / 1400, h / 870, 1.3)
      for (let group = 0; group < 2; group++) {
        const dir = group ? 1 : -1
        const x = group
          ? ((w * 0.25 + t * 10) % (w + 340)) - 170
          : w + 170 - ((w * 0.57 + 155 + t * 14) % (w + 340))
        const y = h * (group ? 0.55 : 0.31) + 12 * Math.sin(t * 0.21)
        const size = schoolScale * (group ? 0.69 : 1)
        for (let i = 0; i < 14; i++) {
          const phase = t * 3.8 + i * 12.13
          const length = (8 + Math.cos(i * 6.912) * 4) * size
          ctx.save()
          ctx.globalAlpha = 0.22 + 0.12 * Math.sin(i + 3)
          ctx.translate(
            x - dir * size * (i * 11 + Math.sin(i * 9) * 30),
            y + size * (Math.sin(i * 2.7) * 25 + Math.cos(phase * 0.43) * 6 - i * 2.5),
          )
          ctx.scale(dir * length, length)
          ctx.rotate(Math.sin(phase * 0.43) * 0.07 - 0.08)
          ctx.beginPath()
          ctx.moveTo(0.98, 0)
          ctx.quadraticCurveTo(0.26, -0.53, -0.57, -0.06)
          const tip = -1.05 + Math.sin(phase) * 0.12
          ctx.lineTo(tip, -0.3)
          ctx.lineTo(tip + 0.1, 0)
          ctx.lineTo(tip, 0.3)
          ctx.lineTo(-0.57, 0.06)
          ctx.quadraticCurveTo(0.26, 0.55, 0.98, 0)
          ctx.fill()
          ctx.restore()
        }
      }
      ctx.globalAlpha = 1
      drawWildlife(ctx, w, h, t, biome)
      ctx.globalCompositeOperation = 'screen'
      dots.forEach(({ x, y, phase, speed, r }, i) => {
        if (w < 640 && i % 2) return
        const X = x * w + Math.sin(phase + t * 0.46) * 14,
          Y = ((y * (h + 42) - ((t * speed * (i < 24 ? 1.6 : 1)) % (h + 42)) + h + 42) % (h + 42)) - 21
        const blink = 0.56 + 0.44 * Math.sin(phase + t * 0.94)
        ctx.beginPath()
        if (i < 24) {
          ctx.globalAlpha = 0.23 + 0.38 * blink
          ctx.strokeStyle = '#7ed6ff'
          ctx.lineWidth = 0.85
          ctx.arc(X, Y, r, 0, Math.PI * 2)
          ctx.stroke()
          const grad = ctx.createRadialGradient(X, Y, 0, X, Y, r)
          grad.addColorStop(0.4, '#82e5ff04')
          grad.addColorStop(1, '#73bcff70')
          ctx.fillStyle = grad
          ctx.fill()
          ctx.beginPath()
          ctx.arc(X - r * 0.31, Y - r * 0.58, r * 0.17, 0, Math.PI * 2)
          ctx.fillStyle = '#edffff'
          ctx.fill()
        } else {
          ctx.globalAlpha = blink * (r > 1.5 ? 0.92 : 0.65)
          ctx.fillStyle = i % 6 ? '#9aefff' : '#fff3ae'
          ctx.arc(X, Y, r, 0, Math.PI * 2)
          ctx.fill()
          if (r > 1.5) {
            const glow = ctx.createRadialGradient(X, Y, 0, X, Y, r * 5)
            glow.addColorStop(0, i % 6 ? '#5cfdffaa' : '#ffb44a99')
            glow.addColorStop(1, '#33aaff00')
            ctx.fillStyle = glow
            ctx.fillRect(X - r * 5, Y - r * 5, 10 * r, 10 * r)
          }
          if (i % 13 === 0 && blink > 0.6) {
            ctx.fillStyle = '#c7ffff'
            ctx.fillRect(X - 0.55, Y - 5, 0.95, 10)
            ctx.fillRect(X - 4, Y - 0.55, 8, 0.95)
          }
        }
      })
    }
    function resize() {
      w = canvas.offsetWidth
      h = canvas.offsetHeight
      const d = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2350000 / Math.max(1, w * h)))
      canvas.width = w * d
      canvas.height = h * d
      ctx.scale(d, d)
      if (still) frame(0)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    if (!still) raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [still, biome])
  return <canvas aria-hidden ref={field} />
})
export const Ocean = memo(function Ocean({
  biome,
  still,
  buddy,
  bloom,
}: {
  biome: number
  still: boolean
  buddy: number
  bloom: number
}) {
  return (
    <div className="ocean" data-region={biome} aria-hidden>
      <div
        key={biome}
        className="backdrop"
        style={{ backgroundImage: 'url(' + src(BIOMES[biome].art) + ')' }}
      />
      <div className="wash" />
      <div className="rays" />
      <Water still={still} biome={biome} />
      <div key={'dive' + biome} className="currentVeil" />
      {bloom >= 3 && <Icon n={2} cls="drifters" />}
      {bloom >= 5 && <Icon n={4} cls="angler" />}
      {bloom >= 9 && <Icon n={8} cls="whale" />}
      {buddy !== -1 && (
        <div key={buddy} className="buddy">
          <i />
          <i />
          <i />
          <Icon n={'pet' + buddy} />
        </div>
      )}
    </div>
  )
})
export function Guardian({ s, refresh }: UI) {
  const last = useRef(-1000)
  const ref = useRef<HTMLButtonElement>(null)
  const motes = useRef<HTMLDivElement>(null)
  const previous = useRef({ game: s, pulses: s.pulses, perfects: s.perfects, resets: s.e.resets })
  useEffect(() => {
    const last = previous.current
    const root = motes.current!
    if (s.reduced || last.game !== s) {
      root.replaceChildren()
    } else if (last.resets < s.e.resets) {
      surge(root, 'rebirth')
    } else if (last.pulses < s.pulses) {
      surge(root, last.perfects < s.perfects ? 'perfect' : 'tide')
    }
    previous.current = { game: s, pulses: s.pulses, perfects: s.perfects, resets: s.e.resets }
  }, [s, s.reduced, s.pulses, s.perfects, s.e.resets])
  function collect(event: MouseEvent) {
    const t = performance.now()
    if (t - last.current < 240) return
    last.current = t
    const amount = tap(s)
    refresh()
    playSound('tap')
    const jelly = ref.current!,
      rect = jelly.getBoundingClientRect()
    if (!s.reduced) {
      jelly.animate(
        [{ scale: '1' }, { scale: '.951', filter: 'brightness(1.28)', offset: 0.28 }, { scale: '1' }],
        { duration: 380, easing: 'ease-out' },
      )
    }
    const root = motes.current!
    const x = event.detail ? event.clientX : rect.left + 0.51 * rect.width
    const y = event.detail ? event.clientY : rect.top + 0.4 * rect.height
    const float = document.createElement('span')
    float.textContent = '+' + fmt(amount, 2)
    float.style.left = x + 'px'
    float.style.top = y + 'px'
    root.appendChild(float)
    setTimeout(() => float.remove(), 950)
    if (!s.reduced) gather(root, { x, y })
  }
  return (
    <>
      <div className="balance" aria-label="Lumen balance">
        <div className="unit">Lumen</div>
        <div className="wealth">
          <Drop />
          <strong>{fmt(Math.floor(s.e.money))}</strong>
        </div>
        <div className="speed">
          +{fmt(income(s), 2)} <span>/ sec</span>
        </div>
      </div>
      <div className={'guardian ' + (s.finished ? 'restored' : '')}>
        <button ref={ref} aria-label="Collect Lumen from the jellyfish" className="jelly" onClick={collect}>
          <Medusa still={s.reduced} golden={s.finished} />
        </button>
      </div>
      <button className="tapHint" onClick={collect}>
        <Pointer size={17} /> Tap to collect{' '}
        <span>
          +{fmt(tapValue(s), 2)} <Drop />
        </span>
      </button>
      <div className="motes" ref={motes} aria-hidden />
    </>
  )
}

interface Trial {
  kind: number
  start: number
  steps: number
  cells: number[]
  zone: number
}
const limit = 7000
const cursor = (ms: number) => 100 - Math.abs(100 - ((ms / 13) % 200))
function shuffled(n: number) {
  const cells = Array.from({ length: n }, (_, i) => i + 1)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return cells
}
export function Pulse({ s, refresh, notify }: UI) {
  const [trial, setTrial] = useState<Trial | null>(null)
  const bar = useRef<HTMLDivElement>(null),
    line = useRef<HTMLDivElement>(null)
  const cooldown = Math.max(0, s.nextPulse - s.totalTime)
  function start() {
    if (s.nextPulse > s.totalTime) return
    const kind = s.reduced ? 1 + (s.pulses % 2) : s.pulses % 3
    setTrial({
      kind,
      start: performance.now(),
      steps: 0,
      cells: shuffled(kind === 2 ? 4 : 5),
      zone: 30 + Math.round(Math.random() * 42),
    })
    s.nextPulse = s.totalTime + PULSE_INTERVAL
    playSound('bubble')
    refresh()
  }
  function finish(q: number) {
    const value = resolvePulse(s, q)
    setTrial(null)
    notify(
      (q === 1 ? 'Perfect!  ' : q > 0.4 ? 'Great!  ' : 'Pulse  ') + '+' + fmt(value) + ' Lumen',
      q === 1 ? 'perfect' : 'reward',
    )
  }
  useEffect(() => {
    if (!trial) return
    let id = 0
    const draw = () => {
      const diff = performance.now() - trial.start
      if (diff >= limit) {
        finish(trial.steps / trial.cells.length)
        return
      }
      if (bar.current) bar.current.style.left = cursor(diff) + '%'
      if (line.current) line.current.style.transform = 'scaleX(' + (1 - diff / limit) + ')'
      id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(id)
  }, [trial])
  function hit(i: number) {
    if (!trial) return
    if (trial.kind === 2 && trial.cells[i] !== trial.steps + 1) {
      playSound('close')
      return
    }
    if (!trial.cells[i]) return
    const next = trial.steps + 1
    if (next === trial.cells.length) return finish(1)
    playSound('bubble')
    setTrial({ ...trial, steps: next, cells: trial.cells.map((c, j) => (i === j ? 0 : c)) })
  }
  return (
    <div className="pulseBox">
      {!trial ? (
        <button
          className={'pulse ' + (cooldown ? 'cool' : '')}
          disabled={cooldown > 0}
          onClick={start}
          title="Play a short challenge for up to 8 seconds of production"
        >
          <div
            className="pulseFill"
            style={{ transform: 'scaleX(' + (1 - cooldown / PULSE_INTERVAL) + ')' }}
          />
          <span className="orb">
            <Waves />
          </span>
          <b>Tidal Pulse</b>
          {cooldown ? (
            <span className="counter">{Math.ceil(cooldown)}s</span>
          ) : (
            <span className="ready">
              Ready <ChevronRight size={17} />
            </span>
          )}
        </button>
      ) : (
        <div className="trial">
          <b>
            {['Stop inside the golden band', 'Pop all five bubbles', 'Tap in order • 1 to 4'][trial.kind]}
          </b>
          {trial.kind === 0 ? (
            <button
              className="timing"
              aria-label="Stop"
              onClick={() => {
                const miss = Math.abs(cursor(performance.now() - trial.start) - trial.zone)
                finish(miss <= 11 ? 1 : miss <= 23 ? 0.55 : 0)
              }}
            >
              <div className="track">
                <span style={{ left: trial.zone - 11 + '%' }} />
                <div ref={bar} />
              </div>{' '}
              Stop
            </button>
          ) : (
            <div className="bubbles">
              {trial.cells.map((n, i) => (
                <button
                  key={i}
                  aria-label={trial.kind === 1 ? 'Pop bubble ' + i : 'Number ' + n}
                  disabled={!n}
                  onClick={() => hit(i)}
                >
                  {!n ? <Check size={18} /> : trial.kind === 2 ? n : <Sparkles size={16} />}
                </button>
              ))}
            </div>
          )}
          <div className="timer" ref={line} />
        </div>
      )}
    </div>
  )
}
