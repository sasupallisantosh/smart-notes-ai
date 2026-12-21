import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'

// The notes list page: fetches all notes on load and renders them as cards.
//
// React concepts demonstrated here:
// - useState: component memory (notes, loading, error)
// - useEffect: run code after render — here, fetch data once when the page mounts
// - conditional rendering: loading / error / empty / list states
// - rendering lists with .map() and the key prop
function NotesList() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  // The empty array [] means: run this effect once, when the component first appears.
  useEffect(() => {
    api
      .listNotes()
      .then((data) => setNotes(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(event, id) {
    // The delete button sits inside a clickable card — stop the click from
    // bubbling up to the card (which would navigate away).
    event.stopPropagation()
    if (!window.confirm('Delete this note?')) return

    try {
      await api.deleteNote(id)
      // Remove the note from local state — no need to refetch the whole list.
      setNotes((current) => current.filter((n) => n.id !== id))
    } catch (err) {
      alert(`Delete failed: ${err.message}`)
    }
  }

  if (loading) return <p className="status-text">Loading notes…</p>
  if (error) return <p className="status-text error">Failed to load: {error}. Is the API running on localhost:5009?</p>
  if (notes.length === 0) {
    return (
      <div className="status-text">
        <p>No notes yet.</p>
        <Link to="/notes/new" className="btn btn-primary">Create your first note</Link>
      </div>
    )
  }

  return (
    <div className="notes-grid">
      {notes.map((note) => (
        <div key={note.id} className="note-card" onClick={() => navigate(`/notes/${note.id}`)}>
          <div className="note-card-header">
            <h3>{note.title}</h3>
            <button className="btn-icon" onClick={(e) => handleDelete(e, note.id)} title="Delete">
              ×
            </button>
          </div>

          {note.summary && <p className="note-summary">{note.summary}</p>}

          {note.tags && (
            <div className="tag-row">
              {note.tags.split(',').map((tag) => (
                <span key={tag} className="tag">{tag.trim()}</span>
              ))}
            </div>
          )}

          <p className="note-date">
            {new Date(note.updatedAt).toLocaleDateString(undefined, {
              month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
            })}
          </p>
        </div>
      ))}
    </div>
  )
}

export default NotesList
