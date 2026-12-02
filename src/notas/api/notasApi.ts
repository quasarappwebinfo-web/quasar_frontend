import { apiJson } from '@/shared/api/apiJson'
import type { NoteCount, NoteOptions, PendingNote, StaffNote } from '@/notas/model/types'

export const NOTES_CHANGED = 'quasar:notes-changed'

export function notifyNotesChanged(): void {
  window.dispatchEvent(new Event(NOTES_CHANGED))
}

export async function listNoteOptions(): Promise<NoteOptions> {
  return apiJson('/api/v1/notas/opciones')
}

export async function listNotes(): Promise<StaffNote[]> {
  return apiJson('/api/v1/notas')
}

export async function createNote(payload: {
  body: string
  obraId?: number | null
  targetUserIds: number[]
}): Promise<StaffNote> {
  return apiJson('/api/v1/notas', {
    method: 'POST',
    body: JSON.stringify({
      body: payload.body,
      obraId: payload.obraId ?? null,
      targetUserIds: payload.targetUserIds,
    }),
  })
}

export async function listPendingNotes(): Promise<PendingNote[]> {
  return apiJson('/api/v1/notas/pendientes')
}

export async function listNoteCounts(): Promise<NoteCount[]> {
  return apiJson('/api/v1/notas/conteo')
}

export async function markNoteViewed(noteId: number): Promise<void> {
  await apiJson(`/api/v1/notas/${noteId}/vista`, { method: 'POST' })
}
