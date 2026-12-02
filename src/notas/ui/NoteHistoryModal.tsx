import { useEffect, useMemo, useState } from 'react'
import { NOTES_CHANGED, listNotes } from '@/notas/api/notasApi'
import type { StaffNote } from '@/notas/model/types'
import { Alert, Modal } from '@/shared/ui'
import styles from './notas.module.css'

type NoteHistoryModalProps = {
  open: boolean
  onClose: () => void
}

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

export function NoteHistoryModal({ open, onClose }: NoteHistoryModalProps) {
  const [notes, setNotes] = useState<StaffNote[]>([])
  const [query, setQuery] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false

    function load() {
      void listNotes()
        .then((data) => {
          if (cancelled) return
          setNotes(data)
          setError(null)
        })
        .catch((err: unknown) => {
          if (cancelled) return
          setError(err instanceof Error ? err.message : 'No se pudo cargar el historial')
        })
        .finally(() => {
          if (!cancelled) setLoaded(true)
        })
    }

    load()
    window.addEventListener(NOTES_CHANGED, load)
    return () => {
      cancelled = true
      window.removeEventListener(NOTES_CHANGED, load)
    }
  }, [open])

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) return notes
    return notes.filter((note) => {
      const scope = note.obraName ?? 'General'
      const people = [
        ...note.targets.map((person) => person.userName),
        ...note.views.map((view) => view.userName),
        ...note.pendingNames,
      ].join(' ')
      return `${scope} ${note.body} ${people}`.toLowerCase().includes(text)
    })
  }, [notes, query])

  return (
    <Modal
      title="Historial de notas"
      description="Quién la marcó como vista, a qué hora, y quién falta."
      open={open}
      wide
      onClose={onClose}
    >
      <div className={styles.history}>
        <input
          className={styles.search}
          type="search"
          value={query}
          placeholder="Buscar por obra, texto o persona"
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Buscar en el historial"
        />
        {error ? <Alert tone="error">{error}</Alert> : null}
        {!loaded && notes.length === 0 ? (
          <p className={styles.historyMeta}>Cargando historial…</p>
        ) : null}
        {loaded && notes.length === 0 ? (
          <p className={styles.historyMeta}>Todavía no hay notas.</p>
        ) : null}
        {loaded && notes.length > 0 && visible.length === 0 ? (
          <p className={styles.historyMeta}>Ninguna nota coincide con la búsqueda.</p>
        ) : null}
        {visible.map((note) => (
          <article key={note.id} className={styles.historyCard}>
            <p className={styles.historyMeta}>
              {note.obraName ?? 'General'}
              {' · '}
              {formatWhen(note.createdAt)}
              {' · '}
              {note.createdByName}
            </p>
            <p className={styles.historyBody}>{note.body}</p>
            <p className={styles.historyMeta}>
              {note.targets.length === 0
                ? 'Todos pueden marcarla'
                : `Solo: ${note.targets.map((person) => person.userName).join(', ')}`}
            </p>
            {note.views.length === 0 ? (
              <p className={styles.pending}>Nadie la ha marcado como vista.</p>
            ) : (
              note.views.map((view) => (
                <p key={`${note.id}-${view.userId}`} className={styles.seen}>
                  {view.userName} la vio el {formatWhen(view.viewedAt)}
                </p>
              ))
            )}
            {note.pendingNames.length > 0 ? (
              <p className={styles.pending}>Falta: {note.pendingNames.join(', ')}</p>
            ) : (
              <p className={styles.seen}>Todos los que debían verla ya la marcaron.</p>
            )}
          </article>
        ))}
      </div>
    </Modal>
  )
}
