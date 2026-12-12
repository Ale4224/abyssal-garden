import { useEffect, useReducer, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Settings, Volume2, VolumeX, ChevronDown, MapPin, CircleHelp, AlertCircle } from 'lucide-react'
import { load, save } from './save'
import { playSound, setAudio } from './audio'
import {
  BIOMES,
  GOALS,
  canClaim,
  canFinish,
  sum,
  tick,
  highestBiome,
  type Game,
  type Away,
  duration,
  diveDuration,
  bonus,
} from './game'
import { prestigeGain } from './economy'
import { type UI, type Panel, Icon, Mark } from './ui'
import { Ocean, Guardian, Pulse } from './Ocean'
import { Panels } from './Panels'
import { Shop } from './Shop'
import './style.css'
import './ocean.css'

const loaded = load()
const initialReturn = tick(loaded.game, Date.now())
function App() {
  const [s, setGame] = useState(loaded.game)
  const [session, newSession] = useReducer((v) => v + 1, 0)
  const [panel, setPanel] = useState<Panel>(initialReturn ? 'away' : null)
  const [away, setAway] = useState<Away | undefined>(initialReturn)
  const [warning, setWarning] = useState(loaded.warning)
  const [, refresh] = useReducer((v) => v + 1, 0)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(0)
  const notify: UI['notify'] = (message, sound) => {
    if (sound) playSound(sound)
    setToast(message)
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2150)
    refresh()
  }
  function open(panel: Panel) {
    setPanel(panel)
    playSound(panel === null ? 'close' : 'open')
    persist()
  }
  function persist() {
    if (!save(s)) setWarning('Browser storage is unavailable. Export your garden in Settings before closing.')
  }
  function replace(g: Game) {
    setAudio(g.sound)
    const report = tick(g, Date.now())
    setAway(report)
    setPanel(report ? 'away' : null)
    setGame(g)
    newSession()
    setWarning(
      save(g) ? undefined : 'Export your garden in Settings before closing. Browser storage is unavailable.',
    )
    notify('Garden loaded', 'unlock')
  }
  useEffect(() => {
    let latestRegion = highestBiome(s)
    let lastSaved = Date.now()
    const unlockAudio = () => {
      if (s.sound) setAudio(true)
    }
    const run = () => {
      if (document.hidden) return
      const now = Date.now()
      const prevDives = s.dives
      const report = tick(s, now)
      if (report) {
        setAway(report)
        setPanel('away')
        persist()
      } else if (highestBiome(s) > latestRegion) {
        notify(BIOMES[highestBiome(s)].name + ' unlocked!', 'unlock')
      } else if (s.dives > prevDives) {
        notify('Expedition complete • Egg found!', 'reward')
      }
      latestRegion = highestBiome(s)
      if (now - lastSaved > 3500) {
        persist()
        lastSaved = now
      }
      refresh()
    }
    function onHidden() {
      if (document.hidden) {
        tick(s, Date.now())
        persist()
      } else run()
    }
    const interval = window.setInterval(run, 125)
    window.addEventListener('pointerdown', unlockAudio, { once: true })
    window.addEventListener('keydown', unlockAudio, { once: true })
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('pagehide', persist)
    window.addEventListener('pageshow', run)
    run()
    return () => {
      clearInterval(interval)
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('pagehide', persist)
      window.removeEventListener('pageshow', run)
    }
  }, [s])
  const ui = { s, open, notify, refresh }
  const actions = [
    ['expeditions', 'Expeditions', 12, false],
    ['hatchery', 'Hatchery', 13, sum(s.eggs) > 0],
    ['journal', 'Journal', 14, canFinish(s) || GOALS.some((_, i) => canClaim(s, i))],
    ['rebirth', 'Rebirth', 15, prestigeGain(s.e) > 0],
  ] as const
  return (
    <main className={s.reduced ? 'still' : ''}>
      <Ocean biome={s.biome} still={s.reduced} buddy={s.buddy} bloom={s.e.levels.filter(Boolean).length} />
      <div className="identity">
        <h1>
          <Mark />
          Abyssal Garden
        </h1>
        <button className="region" aria-label="Choose region" onClick={() => open('map')}>
          <MapPin size={16} />
          {BIOMES[s.biome].name}
          <ChevronDown size={15} />
          {highestBiome(s) > s.biome && <i className="pip" />}
        </button>
      </div>
      <div className="utility">
        <button
          className="pearls"
          aria-label={'Pearls: ' + s.e.stars + '. Open rebirth'}
          onClick={() => open('rebirth')}
        >
          <Icon n={10} />
          {s.e.stars}
        </button>
        <button
          className="round help"
          title="How to play"
          aria-label="How to play"
          onClick={() => open('guide')}
        >
          <CircleHelp />
        </button>
        <button
          className="round"
          title={s.sound ? 'Mute sound' : 'Enable sound'}
          aria-label={s.sound ? 'Mute sound' : 'Enable sound'}
          onClick={() => {
            s.sound = !s.sound
            setAudio(s.sound)
            if (s.sound) playSound('open')
            persist()
            refresh()
          }}
        >
          {s.sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button className="round" title="Settings" aria-label="Settings" onClick={() => open('settings')}>
          <Settings />
        </button>
      </div>
      <nav>
        {actions.map(([key, label, icon, ready]) => (
          <button key={key} onClick={() => open(key)}>
            <div className="porthole">
              <Icon n={icon} />
              {ready && <i className="pip" />}
            </div>
            <span>{label}</span>
            {key === 'expeditions' && s.route >= 0 && (
              <small>{duration(diveDuration(s, s.route) - s.routeTime / bonus(s, 'speed'))}</small>
            )}
          </button>
        ))}
      </nav>
      <div className="playfield">
        <Guardian {...ui} />
        <Pulse {...ui} key={session} />
      </div>
      <Shop {...ui} />
      <Panels {...ui} panel={panel} away={away} replace={replace} />
      <div role="status" className={'toast ' + (toast ? 'visible' : '')}>
        {toast}
      </div>
      {warning && (
        <button
          className="warning"
          onClick={() => {
            setWarning(undefined)
            open('settings')
          }}
        >
          <AlertCircle size={16} />
          {warning}
        </button>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
