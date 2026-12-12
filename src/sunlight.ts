const { cos, sin } = Math
const light = ['#52dfff', '#6effc5', '#bf9cff']
const rim = ['#22e2d9', '#93fabc', '#f88dda']

function fronds(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, biome: number) {
  // Foreground grasses follow the same current, with a phase lag at each tip.
  const scale = Math.min(w / 1150, h / 785, 1.32)
  const painted = ctx.createLinearGradient(0, h, 0, h - 210 * scale)
  painted.addColorStop(0, '#010b20')
  painted.addColorStop(0.7, biome === 2 ? '#251d53' : '#053559')
  painted.addColorStop(1, biome === 2 ? '#824683' : '#147189')
  ctx.globalCompositeOperation = 'source-over'
  for (let bank = 0; bank < 2; bank++) {
    ctx.save()
    if (bank === 1) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    for (let i = 0; i < 13; i++) {
      const n = (i * 17 + bank * 5) % 13
      const x0 = scale * (n * 7 - 14),
        y0 = h + 4
      const height = (56 + 127 * (1 - n / 13) + sin(i * 4.32) * 44) * scale
      const bend = scale * (n * 5 + cos(i * 13.4) * 20)
      const flex = sin(1.39 * t + i * 0.44 + bank * 2)
      const dx = scale * 17 * flex * (bank ? -1 : 1)
      const reach = scale * (18 * cos(t * 0.85 + bank * 9) + 16 * sin(i * 7.7))
      const x = x0 + bend + reach + dx,
        y = y0 - height + flex * scale * 6
      const thick = scale * (7 + 3.5 * sin(n * 6.8))
      ctx.globalAlpha = 0.89
      ctx.fillStyle = painted
      ctx.beginPath()
      ctx.moveTo(x0 - thick * 0.5, y0)
      ctx.bezierCurveTo(x0 + dx - thick, y0 - height * 0.4, x + reach - thick * 1.6, y + height * 0.31, x, y)
      ctx.bezierCurveTo(
        x + reach + thick * 0.48,
        y + height * 0.32,
        x0 + dx + thick * 1.7,
        y0 - height * 0.35,
        x0 + thick * 0.5,
        y0,
      )
      ctx.fill()
      ctx.globalAlpha = 0.18 + 0.13 * flex
      ctx.lineWidth = Math.max(0.65, scale)
      ctx.strokeStyle = rim[biome]
      ctx.stroke()
    }
    ctx.restore()
  }
}

export function drawSunlight(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, biome: number) {
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  // Several moving surface apertures cast a fan of light into the water.
  const cx = w * (w < h ? 0.5 : 0.38)
  const volume = ctx.createLinearGradient(0, 0, 0, h * 0.68)
  volume.addColorStop(0, light[biome])
  volume.addColorStop(1, light[biome] + '00')
  ctx.fillStyle = volume
  for (let i = 0; i < 13; i++) {
    const phase = i * 1.816
    const a = phase + t * (0.56 + 0.21 * sin(i * 0.88))
    const offset = (i - 6) * 0.035 + sin(a) * 0.024
    const x = cx + w * offset,
      end = x + h * (offset * 1.83 - 0.064 + cos(a * 0.93) * 0.081)
    const r = (0.01 + 0.022 * (0.5 + 0.5 * cos(a + 0.35))) * w
    // Thin overlapping penumbrae avoid sharp edges without a full-canvas blur.
    ctx.globalAlpha = 0.013 + 0.011 * sin(a + 0.84)
    for (const width of [r * 1.42, r * 1.09, r * 0.75, r * 0.42]) {
      ctx.beginPath()
      ctx.moveTo(x - width * 0.31, 0)
      ctx.lineTo(x + width * 0.31, 0)
      ctx.lineTo(end + 2.35 * width, h * 0.68)
      ctx.lineTo(end - width * 2.35, h * 0.68)
      ctx.fill()
    }
  }

  // Moving patches of refracted light flatten out towards the horizon.
  ctx.lineCap = 'round'
  ctx.strokeStyle = light[biome]
  for (let i = 0; i < 56; i++) {
    const phase = i * 2.09
    const depth = 0.5 + 0.5 * cos(phase * 1.27)
    const x = w * (0.5 + 0.34 * sin(i * 43.1) + 0.022 * cos(t * 0.78 + phase))
    const y = h * (0.858 + depth * 0.135 + 0.008 * sin(phase + t))
    const spread = (0.009 + 0.036 * depth) * w
    const curve = (1 + 1.9 * depth) * sin(phase + t * 1.6)
    ctx.globalAlpha = (0.06 + 0.065 * sin(t * 1.3 + phase)) * (1 - 0.5 * depth) + 0.012
    ctx.lineWidth = 0.6 + 2.2 * depth
    ctx.beginPath()
    ctx.moveTo(x - spread, y - curve)
    ctx.quadraticCurveTo(x - spread * 0.45, y + curve * 2, x, y)
    ctx.quadraticCurveTo(x + spread * 0.65, y - curve * 1.4, x + spread, y + curve * 0.85)
    ctx.stroke()
  }
  fronds(ctx, w, h, t, biome)
  ctx.restore()
}
