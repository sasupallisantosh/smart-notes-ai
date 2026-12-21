import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../api'

// The note detail page: full content plus the "Ask AI" chat panel —
// the feature that makes this project a portfolio piece.
//
// React concepts demonstrated here:
// - managing a growing list in state (the Q&A thread)
// - derived loading flags per action (asking vs loading)
function NoteDetail() {
  const { id } = useParams()
  const [note, setNote] = useState(null)
  const [error, setError] = useState(null)

  const [question, setQuestion] = useState('')
  const [thread, setThread] = useState([]) // [{question, answer} | {question, pending: true}]
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    api
      .getNote(id)
      .then(setNote)
      .catch((err) => setError(err.message))
  }, [id])

  async function handleAsk(event) {
    event.preventDefault()
    const q = question.trim()
    if (!q || asking) return

    setQuestion('')
    setAsking(true)
    // Show the question immediately with a pending marker — feels instant.
    setThread((current) => [...current, { question: q, pending: true }])

    try {
      const result = await api.askNote(id, q)
      // Replace the pending entry with the real answer.
      setThread((current) =>
        current.map((item) =>
          item.pending && item.question === q ? { question: q, answer: result.answer } : item
        )
      )
    } catch (err) {
      setThread((current) =>
        current.map((item) =>
          item.pending && item.question === q
            ? { question: q, answer: `Error: ${err.message}` }
            : item
        )
      )
    } finally {
      setAsking(false)
    }
  }

  if (error) {
    // A direct URL to a deleted/unknown note lands here — keep it friendly,
    // not raw API error text.
    return (
      <div className="status-text">
        <p>This note doesn't exist (it may have been deleted).</p>
        <Link to="/" className="btn btn-primary">Back to notes</Link>
      </div>
    )
  }
  if (!note) return <p className="status-text">Loading…</p>

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2>{note.title}</h2>
        <Link to={`/notes/${note.id}/edit`} className="btn">Edit</Link>
      </div>

      {note.tags && (
        <div className="tag-row">
          {note.tags.split(',').map((tag) => (
            <span key={tag} className="tag">{tag.trim()}</span>
          ))}
        </div>
      )}

      {note.summary && (
        <div className="ai-summary-box">
          <span className="ai-label">AI summary</span>
          <p>{note.summary}</p>
        </div>
      )}

      <div className="note-content">{note.content}</div>

      <section className="ask-section">
        <h3>Ask AI about this note</h3>

        {thread.length > 0 && (
          <div className="ask-thread">
            {thread.map((item, index) => (
              <div key={index} className="ask-exchange">
                <p className="ask-question">{item.question}</p>
                <p className="ask-answer">{item.pending ? 'Thinking…' : item.answer}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAsk} className="ask-form">
          <input
            type="text"
            placeholder="Ask a question…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={asking}>
            Ask
          </button>
        </form>
      </section>
    </div>
  )
}

export default NoteDetail
