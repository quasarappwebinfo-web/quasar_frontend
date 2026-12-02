export type ChecklistStatus = 'pending' | 'progress' | 'done'

export type ChecklistNote = {
  id: number
  body: string
  status: ChecklistStatus
  createdByName: string
  createdAt: string
}

export type ChecklistItem = {
  id: number
  code: string
  label: string
  name: string
  status: ChecklistStatus
  notes: ChecklistNote[]
}

export type ObraChecklist = {
  items: ChecklistItem[]
}
