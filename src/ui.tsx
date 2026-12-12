import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Game } from './game'
import type { playSound } from './audio'

const art = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' })
export const src = (name: number | string) =>
  art['./art/' + (typeof name === 'number' ? 'i' : '') + name + '.webp']
export const Icon = ({ n, cls = '' }: { n: string | number; cls?: string }) => (
  <img className={'sprite ' + cls} draggable="false" alt="" src={src(n)} />
)
export const Drop = () => <Icon n={9} cls="drop" />
export type Panel =
  | 'map'
  | 'guide'
  | 'settings'
  | 'expeditions'
  | 'hatchery'
  | 'journal'
  | 'rebirth'
  | 'away'
  | 'automatic'
  | 'victory'
  | number
  | null
export type Sound = Parameters<typeof playSound>[0]
export interface UI {
  s: Game
  open: (panel: Panel) => void
  notify: (message: string, sound?: Sound) => void
  refresh: () => void
}
export function Dialog({
  title,
  children,
  onClose,
  icon,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  icon?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dialogBody">
        <div className="modalHead">
          {icon}
          <h2>{title}</h2>
          <button className="round" aria-label="Close" onClick={onClose}>
            <X size={21} />
          </button>
        </div>
        <div className="modalContent">{children}</div>
      </div>
    </dialog>
  )
}
export function Toggle({ value, toggle, label }: { value: boolean; toggle: () => void; label: string }) {
  return (
    <button
      aria-label={label}
      role="switch"
      aria-checked={value}
      onClick={toggle}
      className={'toggle ' + (value ? 'on' : '')}
    >
      <i />
    </button>
  )
}
export function Meter({ fraction }: { fraction: number }) {
  return (
    <div className="meter">
      <div style={{ width: Math.min(1, Math.max(0, fraction)) * 100 + '%' }} />
    </div>
  )
}
export function Mark() {
  return (
    <svg
      viewBox="0 0 56 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M6 29C4 18 13 6 26 6c15 0 23 14 21 24-1 4-5 5-9 2-4 4-9 4-12 0-5 4-9 4-12 0-4 3-7 1-8-3Z"
        fill="#42daca33"
      />
      <path d="M6 29c7-9 33-10 41 1M15 25c1-8 5-15 11-19 6 5 10 11 11 19M13 33c3 7-6 10-3 15m10-13c4 8-7 9-2 19m9-22c4 9-6 12 1 24m6-21c-2 10 9 10 6 18m1-20c-1 7 9 8 6 14" />
      <path d="M45 3v9m-4-4.5h8M3 13v5m-2.5-2.5h5" strokeWidth="1.6" />
      <circle cx="50" cy="21" r="1.5" stroke="none" fill="currentColor" />
    </svg>
  )
}
