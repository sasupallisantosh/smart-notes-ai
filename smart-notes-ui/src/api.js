// Central API helper — every backend call goes through here.
// The backend URL comes from an env variable, defaulting to the local .NET dev server.
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5009'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${await response.text()}`)
  }
  // 204 No Content (delete) has no body to parse
  return response.status === 204 ? null : response.json()
}

async function uploadFile(path, file) {
  // FormData must NOT set Content-Type manually — the browser adds the
  // multipart boundary itself.
  const formData = new FormData()
  formData.append('file', file)
  const response = await fetch(`${API_BASE}${path}`, { method: 'POST', body: formData })
  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${await response.text()}`)
  }
  return response.json()
}

export const api = {
  listNotes: () => request('/api/notes'),
  getNote: (id) => request(`/api/notes/${id}`),
  createNote: (note) => request('/api/notes', { method: 'POST', body: JSON.stringify(note) }),
  updateNote: (id, note) => request(`/api/notes/${id}`, { method: 'PUT', body: JSON.stringify(note) }),
  deleteNote: (id) => request(`/api/notes/${id}`, { method: 'DELETE' }),
  askNote: (id, question) =>
    request(`/api/notes/${id}/ask`, { method: 'POST', body: JSON.stringify({ question }) }),

  listDocuments: () => request('/api/documents'),
  getDocument: (id) => request(`/api/documents/${id}`),
  getDocumentPreview: (id) => request(`/api/documents/${id}/preview`),
  uploadDocument: (file) => uploadFile('/api/documents/upload', file),
  deleteDocument: (id) => request(`/api/documents/${id}`, { method: 'DELETE' }),
  askDocument: (id, question) =>
    request(`/api/documents/${id}/ask`, { method: 'POST', body: JSON.stringify({ question }) }),
}
