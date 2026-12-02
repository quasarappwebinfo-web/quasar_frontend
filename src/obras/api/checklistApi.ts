import { apiJson } from '@/shared/api/apiJson'
import type { ChecklistStatus, ObraChecklist } from '@/obras/model/checklistTypes'

export function getObraChecklist(obraId: number): Promise<ObraChecklist> {
  return apiJson(`/api/v1/obras/${obraId}/checklist`)
}

export function updateObraChecklistItem(
  obraId: number,
  itemId: number,
  payload: { status: ChecklistStatus; note?: string },
): Promise<ObraChecklist> {
  return apiJson(`/api/v1/obras/${obraId}/checklist/${itemId}`, {
    method: 'POST',
    body: JSON.stringify({
      status: payload.status,
      note: payload.note?.trim() ? payload.note.trim() : null,
    }),
  })
}
