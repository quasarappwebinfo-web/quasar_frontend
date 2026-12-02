import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  NOTES_CHANGED,
  listPendingNotes,
  markNoteViewed,
  notifyNotesChanged,
} from '@/notas/api/notasApi'
import type { PendingNote } from '@/notas/model/types'
import styles from './notas.module.css'

function formatWhen(value: string): string {
  const normalized = value.includes('T') ? value : value.replace(' ', 'T')
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function obraIdFromPath(pathname: string): number | null {
  const match = pathname.match(/\/dashboard\/obras\/(\d+)/)
  if (!match) return null
  return Number(match[1])
}

export function NotesInbox() {
  const location = useLocation()
  const [notes, setNotes] = useState<PendingNote[]>([])
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    function load() {
      void listPendingNotes()
        .then((data) => {
          if (!cancelled) setNotes(data)
        })
        .catch(() => {
          if (!cancelled) setNotes([])
        })
    }

    load()
    window.addEventListener(NOTES_CHANGED, load)
    return () => {
      cancelled = true
      window.removeEventListener(NOTES_CHANGED, load)
    }
  }, [])

  const ordered = useMemo(() => {
    const obraId = obraIdFromPath(location.pathname)
    return [...notes].sort((a, b) => {
      function rank(note: PendingNote): number {
        if (obraId != null && note.obraId === obraId) return 0
        if (note.obraId == null) return 1
        return 2
      }
      return rank(a) - rank(b)
    })
  }, [location.pathname, notes])

  async function markViewed(note: PendingNote) {
    setBusyId(note.id)
    setError(null)
    try {
      await markNoteViewed(note.id)
      setNotes((items) => items.filter((item) => item.id !== note.id))
      notifyNotesChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo marcar la nota')
    } finally {
      setBusyId(null)
    }
  }

  if (ordered.length === 0) return null

  return (
    <div className={styles.overlay} role="presentation">
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="notes-title">
        <header className={styles.head}>
          <h2 id="notes-title" className={styles.title}>
            Notas
          </h2>
          <p className={styles.lead}>
            Se quedan aquí hasta que las marques como vistas.
          </p>
        </header>
        <ul className={styles.list}>
          {ordered.map((note) => (
            <li key={note.id} className={styles.card}>
              <p className={styles.meta}>
                {note.obraName ? note.obraName : 'General'}
                {' · '}
                {formatWhen(note.createdAt)}
                {' · '}
                {note.createdByName}
              </p>
              <p className={styles.body}>{note.body}</p>
              <p className={styles.audience}>{note.audience}</p>
              <button
                type="button"
                className={styles.viewBtn}
                disabled={busyId === note.id}
                onClick={() => void markViewed(note)}
              >
                {busyId === note.id ? 'Guardando…' : 'Vista'}
              </button>
            </li>
          ))}
          {error ? <p className={styles.pending}>{error}</p> : null}
        </ul>
      </section>
    </div>
  )
}
