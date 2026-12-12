import { src } from './ui'

type Point = { x: number; y: number }
function center(el: Element, vertical = 0.5): Point {
  const { left, top, width, height } = el.getBoundingClientRect()
  return { x: left + width * 0.5, y: top + height * vertical }
}

// Transient effects are owned by this layer, outside the shop and all hit targets.
function particle(
  layer: HTMLElement,
  type: string,
  point: Point,
  keyframes: Keyframe[],
  duration: number,
  delay = 0,
) {
  const node = document.createElement('i')
  node.className = type
  node.style.left = point.x + 'px'
  node.style.top = point.y + 'px'
  layer.appendChild(node)
  const animation = node.animate(keyframes, { duration, delay, fill: 'both' })
  animation.onfinish = animation.oncancel = () => node.remove()
  return node
}

function sparkRing(layer: HTMLElement, point: Point, count: number, radius: number, time: number, delay = 0) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.11 * Math.random()
    const r = (0.45 + 0.55 * Math.random()) * radius
    const x = Math.sin(angle) * r,
      y = Math.cos(angle) * r
    particle(
      layer,
      i % 3 ? 'fleck' : 'starFleck',
      point,
      [
        { transform: 'scale(0)', opacity: 0 },
        {
          transform: 'translate(' + x * 0.45 + 'px,' + y * 0.45 + 'px) rotate(24deg) scale(1)',
          opacity: 1,
          offset: 0.21,
        },
        { transform: 'translate(' + x + 'px,' + (y - 28) + 'px) rotate(83deg) scale(0)', opacity: 0 },
      ],
      time + 120 * Math.random(),
      delay + (i % 3) * 34,
    )
  }
}

function arc(layer: HTMLElement, from: Point, to: Point, side: number, delay: number, pearl = false) {
  const dx = to.x - from.x,
    dy = to.y - from.y
  const spread = Math.min(0.17 * window.innerWidth, 48 + Math.hypot(dx, dy) * 0.23) * side
  const flight = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14,
      u = t * t * (2 - t)
    const x = dx * u + Math.sin(Math.PI * u) * spread
    const y = dy * u - 26 * Math.sin(Math.PI * u)
    return {
      transform: 'translate(' + x + 'px,' + y + 'px) scale(' + (0.34 + 0.68 * Math.sin(Math.PI * t)) + ')',
      opacity: Math.min(1, t * 7, (1 - t) * 9),
    }
  })
  const ms = pearl ? 1120 : 690
  for (let j = 1; j < 5; j++) particle(layer, pearl ? 'pearlDust' : 'dust', from, flight, ms, delay + j * 26)
  const token = particle(layer, pearl ? 'rewardPearl' : 'goldDrop', from, flight, ms, delay)
  token.style.backgroundImage = 'url(' + src(pearl ? 10 : 9) + ')'
}

function glint(node: Element, delay: number) {
  node.animate([{ scale: '1' }, { scale: '1.24', offset: 0.27 }, { scale: '1' }], {
    duration: 350,
    delay,
    easing: 'ease-out',
  })
}

export function gather(layer: HTMLElement, location: Point) {
  const drop = document.querySelector('.wealth .drop')!
  const sink = center(drop)
  sparkRing(layer, location, 9, 65, 620)
  arc(layer, location, sink, location.x < sink.x ? -1 : 1, 0)
  glint(drop, 565)
  particle(
    layer,
    'tapRing',
    location,
    [
      { transform: 'scale(.16)', opacity: 0.9 },
      { transform: 'scale(1)', opacity: 0 },
    ],
    530,
  )
}

export function surge(layer: HTMLElement, kind: 'tide' | 'perfect' | 'rebirth') {
  const pearl = kind === 'rebirth'
  const strong = kind !== 'tide'
  const target = document.querySelector(pearl ? '.pearls .sprite' : '.wealth .drop')!
  const bell = document.querySelector('.jelly')!
  const origin = center(bell, 0.29)
  const sink = center(target)
  const radius = bell.clientWidth * (strong ? 1.14 : 0.76)
  for (let j = 0; j < (strong ? 3 : 1); j++) {
    const ripple = particle(
      layer,
      'waveRing ' + kind,
      origin,
      [
        { transform: 'scale(.19)', opacity: 0 },
        { transform: 'scale(.57)', opacity: 0.85, offset: 0.28 },
        { transform: 'scale(1.15)', opacity: 0 },
      ],
      1350,
      j * 185,
    )
    ripple.style.width = radius * 2 + 'px'
    ripple.style.height = radius * 2 + 'px'
  }
  sparkRing(layer, origin, strong ? 35 : 18, radius, 1170, 140)
  const count = pearl ? 5 : strong ? 4 : 2
  for (let i = 0; i < count; i++) {
    const side = (i % 2 ? 1 : -1) * (0.86 + 0.5 * Math.floor(i / 2))
    arc(layer, origin, sink, side, 120 + i * 96, pearl)
  }
  glint(target, pearl ? 1210 : 790)
}
