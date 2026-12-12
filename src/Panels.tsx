import { useState } from 'react'
import {
  BadgeCheck,
  Check,
  ChevronRight,
  CircleHelp,
  Heart,
  LockKeyhole,
  Map,
  RefreshCw,
  Settings2,
  Star,
  Waves,
} from 'lucide-react'
import { Dialog, Icon, src, type Panel, type UI, Meter, Drop } from './ui'
import { Expedition, Hatchery, Journal } from './Adventure'
import { Settings } from './Settings'
import { BIOMES, type Game, type Away, boost, fmt, duration, highestBiome } from './game'
import {
  levelBonus,
  nextMilestone,
  output,
  starBonus,
  PRODUCERS,
  prestigeGain,
  PRESTIGE_GOAL,
  prestige,
  MAX_LEVEL,
} from './economy'

function MapView({ s, open, notify }: UI) {
  return (
    <div className="stack">
      <p>Lifetime Lumen opens new waters and expedition routes. Visit any region you’ve discovered.</p>
      {BIOMES.map((b, i) => {
        const locked = highestBiome(s) < i
        return (
          <button
            className="mapScene"
            key={b.name}
            aria-pressed={i === s.biome}
            disabled={locked}
            style={{
              backgroundImage: 'linear-gradient(90deg, #04152df5, #0318326b),url(' + src(b.art) + ')',
            }}
            onClick={() => {
              s.biome = i
              open(null)
              notify(b.name + '  ·  ' + b.depth, 'dive')
            }}
          >
            <b>
              {b.name} {i === s.biome && <Check size={19} />}
            </b>
            <span>
              {locked ? (
                <>
                  <LockKeyhole size={14} /> {fmt(b.at)} lifetime Lumen
                </>
              ) : (
                b.depth + ' deep'
              )}
            </span>
            {!locked && <small>{b.story}</small>}
          </button>
        )
      })}
      <div className="line">
        <span>Lifetime Lumen</span>
        <strong>
          <Drop /> {fmt(s.e.lifetime)}
        </strong>
      </div>
    </div>
  )
}
function Rebirth(ui: UI) {
  const [confirm, setConfirm] = useState(false)
  const { s, open, notify } = ui,
    e = s.e
  const gain = prestigeGain(e),
    target = PRESTIGE_GOAL * 4 ** gain
  return (
    <div className="stack">
      <div className="feature">
        <Icon n={15} />
        <h3>{gain ? gain + ' pearl' + (gain === 1 ? '' : 's') + ' ready' : 'The next tide'}</h3>
        <p>
          Rebirth turns the Lumen earned this run into pearls. Your first pearl doubles all future production.
        </p>
      </div>
      <div className="statGrid">
        <div>
          <small>Pearls held</small>
          <b>{e.stars}</b>
        </div>
        <div>
          <small>Production multiplier</small>
          <b>
            ×{fmt(starBonus(e), 2)} {gain > 0 && ' → ×' + fmt(1 + Math.sqrt(e.stars + gain), 2)}
          </b>
        </div>
      </div>
      <div className="line">
        <b>{gain ? 'Next pearl' : 'First pearl'}</b>
        <span>
          {fmt(e.earned)} / {fmt(target)}
        </span>
      </div>
      <Meter fraction={e.earned / target} />
      <p className="note">
        Your Lumen balance and garden levels reset. Keep all upgrades, companions, expeditions, regions, and
        journal progress. Each reward threshold is four times the last.
      </p>
      {confirm ? (
        <div className="line">
          <button className="secondary" onClick={() => setConfirm(false)}>
            Cancel
          </button>
          <button
            className="primary"
            onClick={() => {
              const n = prestige(e)
              if (n) {
                open(null)
                notify('Reborn with ' + n + ' new pearl' + (n > 1 ? 's' : ''), 'prestige')
              }
            }}
          >
            Reset garden & collect
          </button>
        </div>
      ) : (
        <button className="primary" disabled={!gain} onClick={() => setConfirm(true)}>
          {gain ? 'Begin rebirth' : 'Earn ' + fmt(PRESTIGE_GOAL) + ' Lumen this run'}
        </button>
      )}
    </div>
  )
}
function Species({ s, i }: { s: Game; i: number }) {
  const e = s.e,
    p = PRODUCERS[i],
    level = e.levels[i],
    next = nextMilestone(level)
  return (
    <div className="stack">
      <div className="feature">
        <Icon n={i} />
        <h3>Level {level}</h3>
        <p>{p.description}</p>
      </div>
      <div className="statGrid">
        <div>
          <small>Current production</small>
          <b>{fmt(output(e, i, boost(s)), 2)}/s</b>
        </div>
        <div>
          <small>Level multiplier</small>
          <b>×{fmt(levelBonus(level))}</b>
        </div>
        <div>
          <small>Base per level</small>
          <b>{fmt(p.base)}/s</b>
        </div>
        <div>
          <small>Highest level</small>
          <b>{s.bestLevels[i]}</b>
        </div>
      </div>
      {level < MAX_LEVEL && (
        <>
          <div className="line">
            <b>Next doubling</b>
            <span className="mint">
              {level} / {next}
            </span>
          </div>
          <Meter fraction={level / next} />
        </>
      )}
      <p>
        All levels of this species double their output at level 10, level 25 and every 25 levels after that.
        The green rate in the shop shows what your next purchase adds.
      </p>
    </div>
  )
}
function Guide({ open }: UI) {
  return (
    <div className="stack">
      <p>Restore the Heart of the Abyss. The Journal tracks the four steps to bring it back to life.</p>
      {[
        [
          9,
          'Gather light',
          'Tap the jellyfish for Lumen. Your garden also produces it every second. Buy Glowkelp first, then watch for level 10 and 25 bonuses.',
        ],
        [
          5,
          'Ride the tide',
          'Start a Tidal Pulse every 22 seconds. Stop the marker on gold, pop bubbles, or tap the numbers in order. Earn 3–8 seconds of income before upgrades.',
        ],
        [
          0,
          'Let the reef grow',
          'Auto-grow can spend up to 75% of new income every minute. It runs while you’re away for up to 24 hours per visit. You can spend the full balance yourself.',
        ],
        [
          13,
          'Hatch companions',
          'A free egg awaits in the Hatchery. Start an expedition for more. All your companions boost production, even when they’re resting.',
        ],
        [
          14,
          'Explore deeper',
          'Claim goals in your Journal, upgrade the garden, and unlock new regions with lifetime earnings. At 100B Lumen in one run, rebirth lets you collect pearls.',
        ],
      ].map(([icon, name, copy]) => (
        <div className="row" key={name}>
          <Icon n={icon} />
          <div className="grow">
            <b>{name}</b>
            <small>{copy}</small>
          </div>
        </div>
      ))}
      <button className="primary" onClick={() => open('journal')}>
        Open Journal <ChevronRight size={17} />
      </button>
    </div>
  )
}
export function Panels(props: UI & { panel: Panel; away?: Away; replace: (s: Game) => void }) {
  const { s, panel, open, away } = props
  if (panel === null) return null
  const heading =
    typeof panel === 'number'
      ? PRODUCERS[panel].name
      : {
          map: 'Regions',
          guide: 'How to play',
          settings: 'Settings',
          expeditions: 'Expeditions',
          hatchery: 'Hatchery',
          journal: 'Journal',
          rebirth: 'Rebirth',
          away: 'Welcome back',
          automatic: 'Auto-grow',
          victory: 'Heart of the Abyss',
        }[panel]
  const symbols = {
    map: <Map />,
    guide: <CircleHelp />,
    settings: <Settings2 />,
    expeditions: <Icon n={12} />,
    hatchery: <Icon n={13} />,
    journal: <Icon n={14} />,
    rebirth: <Icon n={10} />,
    away: <Waves />,
    automatic: <RefreshCw />,
    victory: <Heart />,
  }
  return (
    <Dialog
      key={panel}
      title={heading}
      onClose={() => open(null)}
      icon={typeof panel === 'number' ? <Star /> : symbols[panel]}
    >
      {typeof panel === 'number' && <Species s={s} i={panel} />}
      {panel === 'guide' && <Guide {...props} />}
      {panel === 'map' && <MapView {...props} />}
      {panel === 'rebirth' && <Rebirth {...props} />}
      {panel === 'settings' && <Settings {...props} />}
      {panel === 'journal' && <Journal {...props} />}
      {panel === 'hatchery' && <Hatchery {...props} />}
      {panel === 'expeditions' && <Expedition {...props} />}
      {panel === 'away' && away && (
        <div className="stack">
          <div className="feature">
            <Icon n={9} />
            <h3>+{fmt(away.gained)} Lumen</h3>
            <p>
              Your garden grew for {duration(away.time)}
              {away.capped ? ' (the offline limit)' : ''}.
            </p>
          </div>
          <div className="statGrid">
            <div>
              <small>Reinvested</small>
              <b>{fmt(away.spent, 0)}</b>
            </div>
            <div>
              <small>Balance change</small>
              <b>
                {away.gained >= away.spent ? '+' : '−'}
                {fmt(Math.abs(away.gained - away.spent), 0)}
              </b>
            </div>
            <div>
              <small>Garden levels</small>
              <b>+{away.levels}</b>
            </div>
            <div>
              <small>Eggs collected</small>
              <b>+{away.eggs}</b>
            </div>
          </div>
          <button className="primary" onClick={() => open(null)}>
            Return to the garden
          </button>
        </div>
      )}
      {panel === 'automatic' && (
        <div className="stack">
          <p>
            Every minute the garden looks for levels that will pay for themselves quickly. Sometimes it saves
            for a more productive species.
          </p>
          <p>
            Up to 75% of new income goes into the auto-grow budget. You can spend any of your Lumen first.
            Switching auto-grow off releases the entire budget.
          </p>
          <div className="statGrid">
            <div>
              <small>Available to auto-grow</small>
              <b>{fmt(s.e.autoFund)}</b>
            </div>
            <div>
              <small>Next check</small>
              <b>{s.e.auto ? duration(60 - (s.e.elapsed % 60)) : 'Paused'}</b>
            </div>
          </div>
          <button className="primary" onClick={() => open(null)}>
            Got it
          </button>
        </div>
      )}
      {panel === 'victory' && (
        <div className="stack">
          <div className="feature ending">
            <Icon n="pet8" />
            <h3>The garden is restored.</h3>
            <p>
              Nine voices rise through the ruins. Light returns to the oldest depths, and the last of the
              sleeping gardens wakes.
            </p>
          </div>
          <div className="row">
            <BadgeCheck className="mint" />
            <div className="grow">
              <b>Heart of the Abyss</b>
              <small>+25% permanent production. Your garden keeps growing after the story ends.</small>
            </div>
          </div>
          <p>
            {duration(s.totalTime)} in the garden · {s.e.resets} rebirths · {fmt(s.e.lifetime)} lifetime Lumen
          </p>
          <button className="primary" onClick={() => open(null)}>
            Keep growing
          </button>
        </div>
      )}
    </Dialog>
  )
}
