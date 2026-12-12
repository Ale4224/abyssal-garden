import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronRight, Clock3, Compass, Egg, Heart, LockKeyhole, Waves } from 'lucide-react'
import {
  BIOMES,
  ENDING,
  GOALS,
  RANKS,
  ROUTES,
  bonus,
  canClaim,
  canFinish,
  companionBoost,
  dive,
  diveDuration,
  duration,
  fmt,
  hatch,
  highestBiome,
  income,
  petPercent,
  petRank,
  sum,
} from './game'
import { Icon, Meter, Toggle, src, type UI } from './ui'
import './adventure.css'

const eggsLabel = (n: number) => fmt(n) + (n === 1 ? ' egg' : ' eggs')
const biomeOf = (route: number) => Math.floor(route / 3)

// Eggs and completed goals leave their rows immediately. Keep their reveal in the
// fixed dialog heading, above the scrolling list and clear of every button.
function useDiscovery(reduced: boolean) {
  const [discovery, setDiscovery] = useState<{
    header: Element
    title: string
    detail: string
    pet?: number
    id: number
  }>()
  useEffect(() => {
    if (!discovery) return
    const timer = window.setTimeout(() => setDiscovery(undefined), 2100)
    return () => window.clearTimeout(timer)
  }, [discovery])

  function reveal(button: HTMLButtonElement, title: string, detail: string, pet?: number) {
    const header = button.closest('dialog')?.querySelector('.modalHead')
    if (header) setDiscovery({ header, title, detail, pet, id: performance.now() })
  }
  if (!discovery) return { reveal, banner: null }
  const { header, title, detail, pet, id } = discovery
  const hatching = pet !== undefined && !reduced
  const banner = createPortal(
    <div key={id} className={'discovery' + (hatching ? ' hatching' : '')} role="status">
      <div className="discoveryArt" aria-hidden>
        {hatching && (
          <div className="crackingEgg">
            <Icon n={11} cls="shellTop" />
            <Icon n={11} cls="shellBottom" />
          </div>
        )}
        <Icon n={pet === undefined ? 14 : 'pet' + pet} cls="discoveryIcon" />
        {!reduced && Array.from({ length: 10 }, (_, n) => <i key={n} style={{ rotate: n * 36 + 'deg' }} />)}
      </div>
      <div>
        <b>{title}</b>
        <small>{detail}</small>
      </div>
    </div>,
    header,
  )
  return { reveal, banner }
}

export function Expedition({ s, open, refresh, notify }: UI) {
  const [pending, setPending] = useState<number | null>(null)
  const question = useRef<HTMLDivElement>(null)
  const active = s.route
  const available = highestBiome(s)
  const eggs = sum(s.eggs)
  const progress = active < 0 ? 0 : s.routeTime / (ROUTES[active][2] * 60)
  const remaining = active < 0 ? 0 : (1 - progress) * diveDuration(s, active)

  useEffect(() => {
    question.current?.scrollIntoView({ block: 'nearest' })
  }, [pending])
  useEffect(() => {
    setPending(null)
  }, [active])

  function depart(route: number) {
    if (!dive(s, route)) return
    setPending(null)
    refresh()
    notify(route < 0 ? 'Expedition stopped' : 'Diving in ' + ROUTES[route][0], route < 0 ? 'close' : 'dive')
  }

  function confirm(route: number) {
    if (pending !== route || active < 0) return null
    return (
      <div ref={question} className="routeQuestion" role="group" aria-label="Confirm route change">
        <p>Leave {ROUTES[active][0]}? You’ll lose progress on this egg. All collected eggs are safe.</p>
        <div className="line">
          <button className="secondary" onClick={() => setPending(null)}>
            Keep diving
          </button>
          <button className="primary" onClick={() => depart(route)}>
            {route < 0 ? 'Stop dive' : 'Switch route'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="adventure stack">
      {active >= 0 ? (
        <>
          <div
            className="voyage"
            style={{ backgroundImage: 'url(' + src(BIOMES[biomeOf(active)].art) + ')' }}
          >
            <div className="line">
              <div className="grow">
                <b>
                  <Waves size={16} /> {ROUTES[active][0]}
                </b>
                <small>
                  {ROUTES[active][1]} egg in {duration(remaining)}
                </small>
              </div>
              <button className="secondary" onClick={() => setPending(-1)}>
                Stop
              </button>
            </div>
            <Meter fraction={progress} />
          </div>
          {confirm(-1)}
        </>
      ) : (
        <p>
          Choose a route to bring back one companion egg per dive. Expeditions continue while you’re away.
        </p>
      )}
      <div className="line">
        <div className="grow">
          <b>Repeat dives</b>
          <small>Restart this route after each egg.</small>
        </div>
        <Toggle
          label="Repeat dives"
          value={s.repeat}
          toggle={() => {
            s.repeat = !s.repeat
            refresh()
          }}
        />
      </div>
      {eggs > 0 && (
        <button className="secondary" onClick={() => open('hatchery')}>
          <Egg size={16} /> {eggsLabel(eggs)} ready to hatch <ChevronRight size={16} />
        </button>
      )}
      {BIOMES.map((biome, group) => (
        <section key={biome.name} className="stack">
          <div className="line">
            <h3>{biome.name}</h3>
            <span className="note">
              {group > available ? (
                <>
                  <LockKeyhole size={13} /> {fmt(biome.at)} lifetime Lumen
                </>
              ) : (
                biome.depth
              )}
            </span>
          </div>
          {ROUTES.map(([name, pet], i) =>
            biomeOf(i) !== group ? null : (
              <div key={name}>
                <div className={'row' + (i === active ? ' featured' : '')}>
                  <Icon n={'pet' + i} cls={group > available ? 'undiscovered' : ''} />
                  <div className="grow">
                    <b>{name}</b>
                    <small>
                      {pet}
                      {s.pets[i] > 0 && <span className="mint"> · Rank {petRank(s.pets[i])}</span>}
                    </small>
                    <small>
                      <Clock3 size={12} /> {duration(diveDuration(s, i))} per egg
                    </small>
                  </div>
                  {group > available ? (
                    <LockKeyhole className="muted" size={17} aria-label="Locked" />
                  ) : i === active ? (
                    <strong className="mint">{duration(remaining)}</strong>
                  ) : (
                    <button
                      className={active < 0 ? 'primary' : 'secondary'}
                      aria-label={'Dive in ' + name}
                      onClick={() => (active < 0 ? depart(i) : setPending(i))}
                    >
                      Dive
                    </button>
                  )}
                </div>
                {confirm(i)}
              </div>
            ),
          )}
        </section>
      ))}
    </div>
  )
}

export function Hatchery({ s, open, notify, refresh }: UI) {
  const eggs = sum(s.eggs)
  const { reveal, banner } = useDiscovery(s.reduced)
  return (
    <div className="adventure stack">
      {banner}
      <div className="line">
        <div className="grow">
          <b>
            {s.pets.filter(Boolean).length} / {ROUTES.length} companions
          </b>
          <small>
            <span className="mint">+{fmt(companionBoost(s), 2)}% production</span>
          </small>
        </div>
        <button className="secondary" onClick={() => open('expeditions')}>
          <Compass size={16} /> Expeditions
        </button>
      </div>
      {eggs > 0 ? (
        <>
          <h3>Ready to hatch</h3>
          {ROUTES.map(
            ([, pet], i) =>
              s.eggs[i] > 0 && (
                <div key={pet} className="row featured">
                  <Icon n={13} />
                  <div className="grow">
                    <b>{pet}</b>
                    <small>{eggsLabel(s.eggs[i])}</small>
                  </div>
                  <button
                    className="primary"
                    aria-label={'Hatch ' + pet}
                    onClick={(event) => {
                      const amount = s.eggs[i]
                      if (!hatch(s, i)) return
                      reveal(
                        event.currentTarget,
                        pet,
                        `Hatched ×${fmt(amount)} · Rank ${petRank(s.pets[i])}`,
                        i,
                      )
                      refresh()
                      notify(pet + ' hatched' + (amount > 1 ? ' ×' + fmt(amount) : '!'), 'hatch')
                    }}
                  >
                    Hatch{s.eggs[i] > 1 ? ' all' : ''}
                  </button>
                </div>
              ),
          )}
        </>
      ) : (
        <p className="note">
          Bring back eggs from expeditions to discover new companions or raise their ranks.
        </p>
      )}
      <h3>Collection</h3>
      <p className="note">All companions boost production. Choose one to swim beside your jellyfish.</p>
      {ROUTES.map(([route, pet, , story], i) => {
        const count = s.pets[i]
        const rank = petRank(count)
        const next = RANKS[rank]
        const selected = i === s.buddy
        return (
          <div className={'row companion' + (selected ? ' featured' : '')} key={pet}>
            <Icon n={'pet' + i} cls={count ? 'petPortrait' : 'undiscovered'} />
            <div className="grow">
              <b>{pet}</b>
              {count > 0 ? (
                <>
                  <small className="petBonus">
                    Rank {rank} · +{fmt(petPercent(count, i) * bonus(s, 'pet'), 2)}%
                  </small>
                  <small>{story}</small>
                  {next ? (
                    <>
                      <Meter fraction={count / next} />
                      <small>
                        {count} / {next} hatched
                      </small>
                    </>
                  ) : (
                    <small>Max rank · {fmt(count)} hatched</small>
                  )}
                </>
              ) : (
                <small>Found in {route}</small>
              )}
            </div>
            {count > 0 ? (
              <button
                className="secondary"
                aria-label={(selected ? 'Remove ' : 'Select ') + pet}
                onClick={() => {
                  s.buddy = selected ? -1 : i
                  refresh()
                  notify(selected ? pet + ' is resting' : pet + ' joined you', 'bubble')
                }}
              >
                {selected ? 'Remove' : 'Select'}
              </button>
            ) : (
              <LockKeyhole className="muted" size={17} aria-label="Undiscovered" />
            )}
          </div>
        )
      })}
    </div>
  )
}

export function Journal({ s, notify, open, refresh }: UI) {
  const [tab, setTab] = useState(canFinish(s) ? 1 : 0)
  const { reveal, banner } = useDiscovery(s.reduced)
  const claimed = s.goals.filter(Boolean).length
  const ready = GOALS.map((_, i) => i).filter((i) => canClaim(s, i))
  const status = (i: number) => (s.goals[i] ? 2 : canClaim(s, i) ? 0 : 1)
  function claim(indices: number[], button: HTMLButtonElement) {
    const earned = indices.filter((i) => canClaim(s, i))
    if (!earned.length) return
    earned.forEach((i) => {
      s.goals[i] = true
    })
    reveal(
      button,
      earned.length === 1 ? GOALS[earned[0]][0] : earned.length + ' goals claimed',
      '+' + earned.length + '% production',
    )
    refresh()
    notify('+' + earned.length + '% permanent production', 'reward')
  }

  return (
    <div className="adventure stack">
      {banner}
      <div className="seg">
        {['Goals', 'The Heart', 'Stats'].map((label, i) => (
          <button key={label} aria-pressed={tab === i} onClick={() => setTab(i)}>
            {label}
            {i === 0 && ready.length > 0 ? ' (' + ready.length + ')' : ''}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <div className="line">
            <div className="grow">
              <b>
                {claimed} / {GOALS.length} claimed
              </b>
              <small>+1% production per goal, forever.</small>
            </div>
            <button
              className="primary"
              disabled={!ready.length}
              onClick={(event) => claim(ready, event.currentTarget)}
            >
              Claim all
            </button>
          </div>
          {GOALS.map((_, i) => i)
            .sort((a, b) => status(a) - status(b))
            .map((i) => {
              const [title, description, progress, target, art] = GOALS[i]
              const current = progress(s)
              const complete = canClaim(s, i)
              return (
                <div className={'row' + (complete ? ' featured' : '')} key={title}>
                  <Icon n={art} />
                  <div className="grow">
                    <b>{title}</b>
                    <small>{description}</small>
                    {!s.goals[i] && !complete && (
                      <>
                        <Meter fraction={current / target} />
                        <small>
                          {fmt(Math.floor(current))} / {fmt(target)}
                        </small>
                      </>
                    )}
                  </div>
                  {complete && (
                    <button
                      className="primary"
                      aria-label={'Claim ' + title}
                      onClick={(event) => claim([i], event.currentTarget)}
                    >
                      Claim
                    </button>
                  )}
                  {s.goals[i] && <Check size={18} className="mint" aria-label="Claimed" />}
                </div>
              )
            })}
        </>
      )}
      {tab === 1 && (
        <>
          <div className="voyage" style={{ backgroundImage: 'url(' + src('abyss') + ')' }}>
            <h3>
              <Heart size={17} /> Heart of the Abyss
            </h3>
            <p>
              {s.finished
                ? 'The Heart shines again. Your garden produces 25% more Lumen.'
                : 'Restore the garden across all three biomes to rekindle the Heart and earn 25% more Lumen forever.'}
            </p>
          </div>
          {ENDING.map(([label, progress, target]) => {
            const value = Math.min(progress(s), target)
            return (
              <div className="row" key={label}>
                <div className="grow">
                  <b>{label}</b>
                  <Meter fraction={value / target} />
                  <small>
                    {fmt(Math.floor(value))} / {fmt(target)}
                  </small>
                </div>
                {value >= target && <Check className="mint" size={18} aria-label="Complete" />}
              </div>
            )
          })}
          {canFinish(s) && (
            <button
              className="primary"
              onClick={() => {
                if (!canFinish(s)) return
                s.finished = true
                refresh()
                notify('The Heart shines again', 'prestige')
                open('victory')
              }}
            >
              Rekindle the Heart
            </button>
          )}
        </>
      )}
      {tab === 2 && (
        <div className="statGrid">
          {[
            ['Lifetime Lumen', fmt(s.e.lifetime)],
            ['Lumen per second', fmt(income(s), 2)],
            ['Garden age', duration(s.totalTime)],
            ['Current run', duration(s.e.elapsed)],
            ['Rebirths', s.e.resets],
            ['Pearls', s.e.stars],
            ['Expeditions', fmt(s.dives)],
            ['Eggs hatched', fmt(sum(s.pets))],
            ['Jellyfish taps', fmt(s.taps)],
            ['Upgrades', s.upgrades.filter(Boolean).length],
            ['Tidal Pulses', fmt(s.pulses)],
            ['Perfect pulses', fmt(s.perfects)],
          ].map(([label, value]) => (
            <div key={label}>
              <small>{label}</small>
              <b>{value}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
