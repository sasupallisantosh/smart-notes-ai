import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'

// The editor handles BOTH create (/notes/new) and edit (/notes/:id/edit).
// When an :id param exists we load the note and update it; otherwise we create.
//
// React concepts demonstrated here:
// - controlled inputs: input value comes from state, onChange writes back to state
// - useParams: read URL parameters
// - form submission and async handlers
function NoteEditor() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  // In edit mode, load the existing note into the form.
  useEffect(() => {
    if (!isEditing) return
    api
      .getNote(id)
      .then((note) => {
        setTitle(note.title)
        setContent(note.content)
      })
      .catch((err) => setError(err.message))
  }, [id, isEditing])

  async function handleSubmit(event) {
    event.preventDefault() // stop the browser's default form POST/navigation
    setSaving(true)
    setError(null)

    try {
      const payload = { title, content }
      const saved = isEditing ? await api.updateNote(id, payload) : await api.createNote(payload)
      navigate(`/notes/${saved.id}`)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <div className="editor-page">
      <h2>{isEditing ? 'Edit Note' : 'New Note'}</h2>

      <form onSubmit={handleSubmit} className="editor-form">
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="input-title"
        />

        <textarea
          placeholder="Write your note…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          rows={12}
          className="input-content"
        />

        {error && <p className="status-text error">{error}</p>}

        <div className="editor-actions">
          <button type="button" className="btn" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving (AI is working)…' : isEditing ? 'Save changes' : 'Create note'}
          </button>
        </div>
      </form>

      <p className="hint-text">On save, the backend asks AI to summarize and tag your note automatically.</p>
    </div>
  )
}

export default NoteEditor
