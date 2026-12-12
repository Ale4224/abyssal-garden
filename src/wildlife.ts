type Water = CanvasRenderingContext2D
const { sin, cos, PI } = Math

// Different pigments catch the light as the garden descends.
const colours = [
  { back: '#49fff1', side: '#148ddb', fins: '#ffae50', edge: '#a4ffff' },
  { back: '#fff685', side: '#f37c35', fins: '#ff696b', edge: '#a0ffda' },
  { back: '#ffa6e4', side: '#9956f5', fins: '#ffce67', edge: '#dabdff' },
]

function manta(ctx: Water, t: number, edge: string) {
  const beat = t * 1.65
  const bank = 0.66 + 0.17 * sin(t * 0.42)
  // The downstroke travels from shoulder to wingtip. Project the span and
  // vertical displacement separately so the far wing lifts as the near wing dips.
  const tip = sin(beat - 1.3)
  const mid = sin(beat - 0.55)
  const sway = sin(t * 1.9)
  ctx.fillStyle = '#061c4e'
  ctx.beginPath()
  ctx.moveTo(12, -2.5)
  ctx.bezierCurveTo(51, 0, 76, 15 * sway, 111, 12 * sin(t * 1.9 - 1.5))
  ctx.bezierCurveTo(76, 15 * sway + 1, 51, 2, 12, 2.5)
  ctx.fill()

  for (const sign of [-1, 1]) {
    const wing = sign * bank * (87 - 9 * tip * tip) + tip * 26
    const shoulder = sign * bank * 46 + mid * 14
    const sweep = 43 + 8 * cos(beat - 1.3)
    const shade = ctx.createLinearGradient(0, 0, 9, wing)
    shade.addColorStop(0, '#062056')
    shade.addColorStop(0.65, '#114889')
    shade.addColorStop(1, edge)
    ctx.fillStyle = shade
    ctx.beginPath()
    ctx.moveTo(-26, sign * 6)
    ctx.bezierCurveTo(-21, sign * 20, -7, shoulder, sweep, wing)
    ctx.bezierCurveTo(sweep - 32, wing * 0.53, 8, sign * 14, 25, sign * 3)
    ctx.lineTo(9, 0)
    ctx.lineTo(-24, 0)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = edge
    // A soft scalloped band of photophores along each leading edge.
    for (let i = 0; i < 7; i++) {
      const u = i / 7
      const x = -13 + 36 * u ** 1.35
      const y = sign * 10 + u * (wing * 0.7 - sign * 10) + 2 * sin(i * 2.7)
      ctx.beginPath()
      ctx.arc(x, y, 0.91 + 0.44 * sin(beat - i), 0, PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  const mantle = ctx.createLinearGradient(0, -12, 0, 11)
  mantle.addColorStop(0, '#288bc2')
  mantle.addColorStop(0.43, '#0f427e')
  mantle.addColorStop(1, '#061539')
  ctx.fillStyle = mantle
  ctx.beginPath()
  ctx.moveTo(-28, -10)
  ctx.bezierCurveTo(-11, -19, 13, -3, 32, 0)
  ctx.bezierCurveTo(9, 5, -12, 20, -28, 10)
  ctx.quadraticCurveTo(-38, 12, -41, 5)
  ctx.quadraticCurveTo(-35, 9, -31, 4)
  ctx.lineTo(-31, -4)
  ctx.quadraticCurveTo(-35, -9, -41, -5)
  ctx.quadraticCurveTo(-38, -12, -28, -10)
  ctx.fill()
  ctx.fillStyle = edge
  for (const sign of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(-28, sign * 7, 1.1, 0, PI * 2)
    ctx.fill()
  }
}

function reefFish(ctx: Water, beat: number, palette: (typeof colours)[number]) {
  const sweep = 3.2 * sin(beat)
  ctx.fillStyle = palette.fins
  ctx.beginPath()
  ctx.moveTo(8, 0)
  ctx.quadraticCurveTo(15, -3, 21 + sweep, -9)
  ctx.quadraticCurveTo(17 + sweep, 0, 21 + sweep, 8)
  ctx.quadraticCurveTo(16, 3, 8, 0)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-8, -4)
  ctx.quadraticCurveTo(0, -14, 10, -11)
  ctx.lineTo(6, -5)
  ctx.lineTo(9, 10)
  ctx.lineTo(-6, 5)
  ctx.fill()
  const scales = ctx.createLinearGradient(0, -8, 0, 8)
  scales.addColorStop(0, palette.back)
  scales.addColorStop(0.55, palette.side)
  scales.addColorStop(1, '#14356b')
  ctx.fillStyle = scales
  ctx.beginPath()
  ctx.moveTo(-15, 1)
  ctx.bezierCurveTo(-10, -10, -1, -11, 12, -1)
  ctx.lineTo(12, 1)
  ctx.bezierCurveTo(3, 7, -5, 12, -15, 1)
  ctx.fill()
  ctx.fillStyle = palette.edge
  ctx.beginPath()
  ctx.moveTo(-14, 0)
  ctx.quadraticCurveTo(-4, -7, 11, -0.5)
  ctx.quadraticCurveTo(-4, -3, -14, 0)
  ctx.fill()
  ctx.fillStyle = '#041641'
  ctx.beginPath()
  ctx.arc(-9, -1, 1.55, 0, 2 * PI)
  ctx.fill()
  ctx.fillStyle = palette.fins
  ctx.beginPath()
  ctx.moveTo(-5, 0)
  ctx.quadraticCurveTo(-2, 6, 3, 5 + sweep * 0.52)
  ctx.lineTo(0, 0)
  ctx.fill()
}

const formation = [
  [0, 0, 1],
  [38, -26, 0.81],
  [54, 17, 0.93],
  [90, -7, 0.74],
  [119, 18, 0.57],
]

export function drawWildlife(ctx: Water, width: number, height: number, time: number, biome: number) {
  if (!width || !height) return
  const palette = colours[biome] ?? colours[0]
  const scale = Math.min(width / 890, height / 850, 1.35)
  const compact = width < height * 1.35
  ctx.save()
  ctx.globalCompositeOperation = 'source-over'
  // Give the ray enough room to leave the frame completely before it returns.
  const x = width * ((compact ? 0.84 : 0.54) - ((time * 0.031) % 1.88))
  const rayX = x < -0.32 * width ? x + 1.88 * width : x
  if (rayX < width + 60 * scale && rayX > -135 * scale) {
    ctx.save()
    ctx.translate(rayX, height * (0.24 + 0.043 * sin(time * 0.32)) - 4 * scale * sin(time * 1.65))
    ctx.rotate(-0.2 * cos(time * 0.32))
    ctx.scale(scale, scale)
    ctx.globalAlpha = 0.52 + 0.12 * cos(time * 0.4)
    manta(ctx, time, palette.edge)
    ctx.restore()
  }

  // Each follower takes the same rising and falling route a little later.
  const lead = (compact ? 0.82 : 0.535) - ((time * 0.048) % 1.55)
  const head = (lead < -0.29 ? lead + 1.55 : lead) * width
  for (let i = 0; i < formation.length; i++) {
    const [lag, depth, size] = formation[i]
    const cx = head + scale * (lag + 5 * sin(i * 2 + time * 1.5))
    if (cx < -30 * scale || cx > width + 30 * scale) continue
    const phase = (cx / width) * 10.5 + time * 0.08
    const cy = height * (0.65 + 0.041 * sin(phase)) + scale * (depth + 6 * sin(i * 2.2 + time * 1.8))
    const beat = 10 * time + i * 2
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(0.35 * cos(phase) + 0.055 * sin(beat))
    ctx.scale(scale * size, scale * size)
    ctx.globalAlpha = 0.57 + size * 0.24 + sin(beat * 0.27) * 0.08
    reefFish(ctx, beat, palette)
    ctx.restore()
  }
  ctx.restore()
}
