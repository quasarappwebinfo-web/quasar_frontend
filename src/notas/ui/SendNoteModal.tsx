import { useEffect, useMemo, useState } from 'react'
import { createNote, listNoteOptions, notifyNotesChanged } from '@/notas/api/notasApi'
import type { NoteOptions } from '@/notas/model/types'
import { Alert, Button, Field, Modal, TextArea, TextSelect } from '@/shared/ui'
import styles from './notas.module.css'

type SendNoteModalProps = {
  open: boolean
  onClose: () => void
}

export function SendNoteModal({ open, onClose }: SendNoteModalProps) {
  const [options, setOptions] = useState<NoteOptions>({ users: [], obras: [] })
  const [body, setBody] = useState('')
  const [obraId, setObraId] = useState('')
  const [targets, setTargets] = useState<number[]>([])
  const [userQuery, setUserQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    void listNoteOptions()
      .then((nextOptions) => {
        if (!cancelled) setOptions(nextOptions)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'No se pudieron cargar las obras y usuarios')
      })
    return () => {
      cancelled = true
    }
  }, [open])

  const visibleUsers = useMemo(() => {
    const query = userQuery.trim().toLowerCase()
    if (!query) return options.users
    return options.users.filter((user) =>
      `${user.name} ${user.username}`.toLowerCase().includes(query),
    )
  }, [options.users, userQuery])

  function toggleTarget(userId: number) {
    setTargets((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    )
  }

  async function submit() {
    setSaving(true)
    setError(null)
    try {
      await createNote({
        body,
        obraId: obraId ? Number(obraId) : null,
        targetUserIds: targets,
      })
      setBody('')
      setObraId('')
      setTargets([])
      setUserQuery('')
      setSent(true)
      notifyNotesChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la nota')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Enviar nota"
      description="La ven todos. Si eliges personas, solo ellas pueden marcarla como vista."
      open={open}
      wide
      onClose={() => {
        if (!saving) onClose()
      }}
    >
      <div className={styles.composer}>
        <Field label="Nota">
          <TextArea
            value={body}
            onChange={(event) => {
              setBody(event.target.value)
              setSent(false)
            }}
            required
            rows={4}
            placeholder="Escribe lo que deben tener en cuenta"
          />
        </Field>
        <Field label="Alcance" hint="General aparece al abrir la app. Por obra, al entrar a esa obra.">
          <TextSelect value={obraId} onChange={(event) => setObraId(event.target.value)}>
            <option value="">General</option>
            {options.obras.map((obra) => (
              <option key={obra.id} value={obra.id}>
                {obra.name}
              </option>
            ))}
          </TextSelect>
        </Field>
        <Field
          label="Quién puede marcarla como vista"
          hint="Si no eliges a nadie, todos pueden marcarla."
        >
          <input
            className={styles.search}
            type="search"
            value={userQuery}
            placeholder="Buscar usuario"
            onChange={(event) => setUserQuery(event.target.value)}
            aria-label="Buscar usuario"
          />
          <div className={styles.people}>
            {visibleUsers.length === 0 ? (
              <p className={styles.historyMeta}>No hay usuarios con ese nombre.</p>
            ) : (
              visibleUsers.map((user) => (
                <label key={user.id} className={styles.person}>
                  <input
                    type="checkbox"
                    checked={targets.includes(user.id)}
                    onChange={() => toggleTarget(user.id)}
                  />
                  <span>
                    {user.name}
                    <span className={styles.historyMeta}> · {user.username}</span>
                  </span>
                </label>
              ))
            )}
          </div>
        </Field>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {sent ? <Alert tone="success">Nota enviada.</Alert> : null}
        <Button disabled={saving || !body.trim()} onClick={() => void submit()}>
          {saving ? 'Enviando…' : 'Enviar nota'}
        </Button>
      </div>
    </Modal>
  )
}
