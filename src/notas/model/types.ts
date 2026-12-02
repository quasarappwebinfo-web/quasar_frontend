export type NotePerson = {
  userId: number
  userName: string
}

export type NoteViewItem = {
  userId: number
  userName: string
  viewedAt: string
}

export type StaffNote = {
  id: number
  body: string
  obraId: number | null
  obraName: string | null
  createdByName: string
  createdAt: string
  targets: NotePerson[]
  views: NoteViewItem[]
  pendingNames: string[]
}

export type PendingNote = {
  id: number
  body: string
  obraId: number | null
  obraName: string | null
  createdByName: string
  createdAt: string
  audience: string
  directedToYou: boolean
}

export type NoteCount = {
  obraId: number
  count: number
}

export type NoteOptions = {
  users: { id: number; name: string; username: string }[]
  obras: { id: number; name: string }[]
}
