import { useEffect, useState } from 'react'
import { getObraChecklist, updateObraChecklistItem } from '@/obras/api/checklistApi'
import type { ChecklistItem, ChecklistStatus } from '@/obras/model/checklistTypes'
import { Alert, Button, Field, Modal, TextArea } from '@/shared/ui'
import { cn } from '@/shared/lib/cn'
import styles from './ProjectView.module.css'

const STATUS_LABEL: Record<ChecklistStatus, string> = {
  pending: 'Sin empezar',
  progress: 'En curso',
  done: 'Listo',
}

const STATUS_CLASS = {
  pending: styles.check_pending,
  progress: styles.check_progress,
  done: styles.check_done,
} as const

function formatWhen(value: string): string {
  const normalized = value.includes('T') ? value : value.replace(' ', 'T')
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

type ObraChecklistProps = {
  obraId: number
}

export function ObraChecklist({ obraId }: ObraChecklistProps) {
  const [items, setItems] = useState<ChecklistItem[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [status, setStatus] = useState<ChecklistStatus>('pending')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void getObraChecklist(obraId)
      .then((data) => {
        if (!cancelled) setItems(data.items)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setLoadError(err instanceof Error ? err.message : 'No se pudo cargar el checklist')
      })
    return () => {
      cancelled = true
    }
  }, [obraId])

  const selected = items.find((item) => item.id === selectedId) ?? null

  function openItem(item: ChecklistItem) {
    setSelectedId(item.id)
    setStatus(item.status)
    setNote('')
    setError(null)
  }

  async function save() {
    if (!selected) return
    setSaving(true)
    setError(null)
    try {
      const data = await updateObraChecklistItem(obraId, selected.id, {
        status,
        note,
      })
      setItems(data.items)
      setNote('')
      setSelectedId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className={styles.checkCard}>
      <div className={styles.checkHead}>
        <h2 className={styles.kpiTitle}>Checklist</h2>
        <p className={styles.kpiHint}>En curso si ya se avanzó y sigue.</p>
      </div>
      {loadError ? <p className={styles.checkError}>{loadError}</p> : null}
      <div className={styles.checkTrack}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn(styles.checkItem, STATUS_CLASS[item.status])}
            onClick={() => openItem(item)}
          >
            <span className={styles.checkMark} aria-hidden="true">
              {item.status === 'done' ? '✓' : item.status === 'progress' ? '–' : ''}
            </span>
            <span className={styles.checkLabel}>{item.label}</span>
            {item.notes.length > 0 ? (
              <span className={styles.checkCount}>{item.notes.length}</span>
            ) : null}
          </button>
        ))}
      </div>

      <Modal
        title={selected ? selected.label : 'Checklist'}
        description={selected ? selected.name : undefined}
        open={selected != null}
        onClose={() => {
          if (!saving) setSelectedId(null)
        }}
      >
        {selected ? (
          <div className={styles.checkForm}>
            <div className={styles.checkStates} role="group" aria-label="Estado del rubro">
              {(['pending', 'progress', 'done'] as ChecklistStatus[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  className={cn(styles.stateBtn, status === value && styles.stateBtnOn)}
                  aria-pressed={status === value}
                  onClick={() => setStatus(value)}
                >
                  {STATUS_LABEL[value]}
                </button>
              ))}
            </div>
            <Field
              label="Qué se hizo"
              hint="Si el rubro sigue andando, déjalo en curso y anota el avance. Puedes sumar otra nota después."
            >
              <TextArea
                value={note}
                rows={3}
                placeholder="Se entregaron los planos de arquitectura del primer piso"
                onChange={(event) => setNote(event.target.value)}
              />
            </Field>
            {error ? <Alert tone="error">{error}</Alert> : null}
            <Button disabled={saving} onClick={() => void save()}>
              {saving ? 'Guardando…' : 'Guardar'}
            </Button>
            {selected.notes.length > 0 ? (
              <div className={styles.checkNotes}>
                {selected.notes.map((entry) => (
                  <p key={entry.id} className={styles.checkNote}>
                    <span>
                      {STATUS_LABEL[entry.status]} · {formatWhen(entry.createdAt)} · {entry.createdByName}
                    </span>
                    {entry.body}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </article>
  )
}
