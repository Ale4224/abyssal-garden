import { useRef, useState } from 'react'
import { BookOpen, Download, RefreshCw, RotateCcw, Upload, Volume2, Waves } from 'lucide-react'
import { setAudio } from './audio'
import { AUTO_SHARE } from './economy'
import { BIOMES, fmt, newGame, type Game } from './game'
import { decode, encode } from './save'
import { Toggle, type UI } from './ui'

export function Settings({ s, open, refresh, replace }: UI & { replace: (g: Game) => void }) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Game | 'reset' | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [message, setMessage] = useState('')

  function download() {
    try {
      const file = new Blob([encode(s)], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'abyssal-garden-' + new Date().toISOString().slice(0, 10) + '.json'
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      setMessage('Check your downloads for the garden save file.')
    } catch {
      setMessage('Could not export this garden. Please try again before closing the tab.')
    }
  }

  async function readSave(file: File) {
    setMessage('')
    try {
      if (file.size > 65_536) throw new Error()
      setPending(decode(await file.text()))
    } catch {
      setMessage('Could not read that save. Choose a JSON file exported from Abyssal Garden.')
    }
  }

  if (pending) {
    const reset = pending === 'reset'
    return (
      <div className="stack">
        <h3>{reset ? 'Start a new garden?' : 'Import this garden?'}</h3>
        {!reset && (
          <div className="row">
            <Upload size={20} className="mint" />
            <div className="grow">
              <b>
                {BIOMES[pending.biome].name} · {fmt(pending.e.lifetime)} lifetime Lumen
              </b>
              <small>Saved {new Date(pending.savedAt).toLocaleString()}</small>
            </div>
          </div>
        )}
        <p>
          {reset
            ? 'This erases your entire garden, including companions, permanent upgrades and pearls.'
            : 'Importing will replace your current garden on this device.'}{' '}
          Export a copy first to keep your progress.
        </p>
        {reset && (
          <label className="row">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            I want to erase all progress.
          </label>
        )}
        <div className="line">
          <button
            autoFocus
            className="secondary"
            onClick={() => {
              setPending(null)
              setConfirmed(false)
            }}
          >
            Cancel
          </button>
          <button
            className={reset ? 'danger' : 'primary'}
            disabled={reset && !confirmed}
            onClick={() => replace(reset ? newGame() : pending)}
          >
            {reset ? 'Erase garden' : 'Replace garden'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="row">
        <Volume2 className="mint" size={20} />
        <div className="grow">
          <b>Sound</b>
          <small>Ocean ambience, music and effects</small>
        </div>
        <Toggle
          label="Sound"
          value={s.sound}
          toggle={() => {
            s.sound = !s.sound
            setAudio(s.sound)
            refresh()
          }}
        />
      </div>
      <div className="row">
        <Waves className="mint" size={20} />
        <div className="grow">
          <b>Reduce motion</b>
          <small>Limit animations and moving targets</small>
        </div>
        <Toggle
          label="Reduce motion"
          value={s.reduced}
          toggle={() => {
            s.reduced = !s.reduced
            refresh()
          }}
        />
      </div>
      <div className="row">
        <RefreshCw className="mint" size={20} />
        <div className="grow">
          <b>Auto-grow</b>
          <small>Reinvest up to {100 * AUTO_SHARE}% of new Lumen each minute</small>
        </div>
        <Toggle
          label="Auto-grow"
          value={s.e.auto}
          toggle={() => {
            s.e.auto = !s.e.auto
            s.e.autoFund = 0
            refresh()
          }}
        />
      </div>
      <button className="secondary" onClick={() => open('guide')}>
        <BookOpen size={18} /> Game guide
      </button>
      <h3>Garden saves</h3>
      <div className="note">Progress saves in this browser. Export a copy to play on another device.</div>
      <div className="line">
        <button className="secondary grow" onClick={download}>
          <Download size={18} /> Export
        </button>
        <button className="secondary grow" onClick={() => fileInput.current?.click()}>
          <Upload size={18} /> Import
        </button>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept=".json,application/json"
          aria-label="Garden save file"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void readSave(file)
          }}
        />
      </div>
      {message && (
        <div className="note" role="status">
          {message}
        </div>
      )}
      <button className="danger" onClick={() => setPending('reset')}>
        <RotateCcw size={17} /> Reset garden
      </button>
    </div>
  )
}
