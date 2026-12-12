import { useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react'
import { Info, Sprout, Sparkles, Check, RefreshCw } from 'lucide-react'
import { type UI, Icon, Drop, Toggle } from './ui'
import { fmt, boost, UPGRADES, upgrade, recordLevels, sum } from './game'
import {
  PRODUCERS,
  affordable,
  buy,
  price,
  levelBonus,
  output,
  starBonus,
  MAX_LEVEL,
  AUTO_INTERVAL,
} from './economy'
import './shopMotion.css'

interface Purchase {
  id: number
  special: boolean
  label: string
  top: number
  left: number
  width: number
  height: number
}

export function Shop({ s, refresh, open, notify }: UI) {
  const [tab, setTab] = useState(0)
  const [qty, setQty] = useState<1 | 10 | 'max'>(1)
  const list = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLDivElement>(null)
  const [purchase, setPurchase] = useState<Purchase | null>(null)
  const [growth, setGrowth] = useState(0)
  const e = s.e
  const total = sum(e.levels)
  const minute = Math.floor(e.elapsed / AUTO_INTERVAL)
  const previous = useRef({ e, total, minute })
  useLayoutEffect(() => {
    const last = previous.current
    previous.current = { e, total, minute }
    if (e !== last.e || s.reduced || !e.auto || minute < last.minute) {
      setGrowth(0)
    } else if (minute > last.minute && total > last.total) {
      setGrowth(total - last.total)
    }
  }, [e, e.auto, minute, total, s.reduced])
  useLayoutEffect(() => setPurchase(null), [tab, e, s.reduced])

  // Upgrades immediately move to the bottom. Keep the glint where the player clicked.
  function glint(button: HTMLButtonElement, label: string, special: boolean) {
    if (s.reduced) return
    const row = button.parentElement!
    setPurchase({
      id: performance.now(),
      special,
      label,
      top: row.offsetTop,
      left: row.offsetLeft,
      width: row.offsetWidth,
      height: row.offsetHeight,
    })
  }
  useLayoutEffect(() => {
    const el = list.current!,
      indicator = thumb.current!
    const update = () => {
      const ratio = el.clientHeight / el.scrollHeight
      indicator.hidden = ratio >= 1
      indicator.style.height = ratio * 100 + '%'
      indicator.style.top = (el.scrollTop / el.scrollHeight) * 100 + '%'
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    for (const item of el.children) observer.observe(item)
    el.addEventListener('scroll', update)
    update()
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [tab])
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (event.type === 'pointerdown') event.currentTarget.setPointerCapture(event.pointerId)
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const el = list.current!,
      track = event.currentTarget.getBoundingClientRect()
    el.scrollTop = ((event.clientY - track.top) / track.height) * el.scrollHeight - el.clientHeight / 2
  }
  const factor = boost(s)
  const ready = UPGRADES.some((u, i) => !s.upgrades[i] && e.money >= u[2])
  const buyButton = (
    cost: number,
    label: string,
    action: (button: HTMLButtonElement) => void,
    extra?: ReactNode,
  ) => (
    <button
      className="price"
      disabled={cost > e.money}
      aria-label={label + ' for ' + fmt(cost) + ' Lumen'}
      onClick={(event) => action(event.currentTarget)}
    >
      {Number.isFinite(cost) ? (
        <>
          <Drop />
          {fmt(cost)}
          {extra}
        </>
      ) : (
        'Max'
      )}
    </button>
  )
  return (
    <section aria-label="Garden shop" className="shop glass">
      <div className="tabs">
        <button onClick={() => setTab(0)} aria-pressed={tab === 0}>
          <Sprout /> Garden
        </button>
        <button onClick={() => setTab(1)} aria-pressed={tab === 1}>
          <Sparkles /> Upgrades {ready && <i className="pip" />}
        </button>
      </div>
      {!tab ? (
        <div className="buyAmount">
          <span>Buy amount</span>
          <div className="seg">
            {([1, 10, 'max'] as const).map((x) => (
              <button key={x} aria-pressed={x === qty} onClick={() => setQty(x)}>
                {x === 'max' ? 'Max' : '×' + x}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="buyAmount">
          <span>Permanent upgrades</span>
          <strong>
            {s.upgrades.filter(Boolean).length} / {UPGRADES.length}
          </strong>
        </div>
      )}
      <div className="scrollWrap">
        <div
          className="listing"
          ref={list}
          key={tab}
          tabIndex={0}
          aria-label={tab ? 'Upgrades' : 'Garden species'}
        >
          {!tab
            ? PRODUCERS.map((p, i) => {
                const level = e.levels[i]
                const cost = price(e, i, qty)
                const amount = qty === 'max' ? Math.max(1, affordable(e, i)) : qty
                const current = output(e, i, factor)
                const future = (level + amount) * levelBonus(level + amount) * p.base * starBonus(e) * factor
                return (
                  <div className={'shopRow ' + (level ? 'owned' : '')} key={i}>
                    <button className="details" aria-label={p.name + ' details'} onClick={() => open(i)}>
                      <Icon n={i} cls="art" />
                      <span className="itemLabel">
                        <b>{p.name}</b>
                        <span className="sub">
                          <span className="lv">Lv. {level}</span>
                          <span className="rate">
                            {level >= MAX_LEVEL ? 'Max' : '+' + fmt(future - current) + '/s'}
                          </span>
                        </span>
                      </span>
                    </button>
                    {buyButton(
                      cost,
                      'Buy ' + amount + ' ' + p.name,
                      (button) => {
                        const n = buy(e, i, qty)
                        if (!n) return
                        recordLevels(s)
                        const doubled = levelBonus(level) < levelBonus(level + n)
                        glint(button, doubled ? '×' + fmt(levelBonus(level + n)) : '+' + n, doubled || !level)
                        notify(
                          !level
                            ? p.name + ' discovered!'
                            : doubled
                              ? p.name + ' • ×' + fmt(levelBonus(level + n)) + ' output'
                              : p.name + '  +' + n,
                          !level || doubled ? 'unlock' : 'buy',
                        )
                      },
                      qty === 'max' && amount > 1 ? <small>×{amount}</small> : null,
                    )}
                  </div>
                )
              })
            : UPGRADES.map((u, i) => ({ u, i }))
                .sort((a, b) => +s.upgrades[a.i] - +s.upgrades[b.i])
                .map(({ u, i }) => (
                  <div className="shopRow upgrade" key={i}>
                    <Icon n={u[3]} cls="art" />
                    <div className="itemLabel">
                      <b>{u[0]}</b>
                      <span>{u[1]}</span>
                    </div>
                    {s.upgrades[i] ? (
                      <span className="check">
                        <Check size={16} /> Owned
                      </span>
                    ) : (
                      buyButton(u[2], 'Buy ' + u[0], (button) => {
                        if (!upgrade(s, i)) return
                        glint(button, '', true)
                        notify(u[0] + ' unlocked', 'unlock')
                      })
                    )}
                  </div>
                ))}
          <div className="listEnd">✦</div>
          {purchase && !s.reduced && (
            <div
              aria-hidden
              key={purchase.id}
              className={'shopGlint' + (purchase.special ? ' golden' : '')}
              style={{
                top: purchase.top,
                left: purchase.left,
                width: purchase.width,
                height: purchase.height,
              }}
              onAnimationEnd={(event) => {
                if (event.animationName === 'shopGlintFade') setPurchase(null)
              }}
            >
              <span>{purchase.label || <Check size={18} />}</span>
              {purchase.special && (
                <>
                  <i />
                  <i />
                  <i />
                  <i />
                </>
              )}
            </div>
          )}
        </div>
        <div className="scrollTrack" aria-hidden onPointerDown={drag} onPointerMove={drag}>
          <div ref={thumb} />
        </div>
      </div>
      <div className="autoRow">
        <button onClick={() => open('automatic')}>
          <RefreshCw size={17} className={e.auto ? 'mint' : ''} /> Auto-grow <Info size={15} />
        </button>
        {growth > 0 && !s.reduced && (
          <span className="autoGain" aria-hidden onAnimationEnd={() => setGrowth(0)}>
            <Sprout size={15} /> +{growth}
          </span>
        )}
        <Toggle
          label="Auto-grow"
          value={e.auto}
          toggle={() => {
            e.auto = !e.auto
            e.autoFund = 0
            refresh()
            notify(e.auto ? 'Auto-grow enabled' : 'Auto-grow paused', 'open')
          }}
        />
      </div>
    </section>
  )
}
