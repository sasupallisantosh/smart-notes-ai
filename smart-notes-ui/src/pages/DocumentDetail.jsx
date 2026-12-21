import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../api'

// Document detail: AI summary, extracted-text preview, and the Ask AI panel —
// same Q&A pattern as NoteDetail, but over the document's extracted text.
function DocumentDetail() {
  const { id } = useParams()
  const [document, setDocument] = useState(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)

  const [question, setQuestion] = useState('')
  const [thread, setThread] = useState([])
  const [asking, setAsking] = useState(false)

  // Two independent fetches can run in parallel with Promise.all —
  // the page needs both the metadata and the text preview.
  useEffect(() => {
    Promise.all([api.getDocument(id), api.getDocumentPreview(id)])
      .then(([doc, previewData]) => {
        setDocument(doc)
        setPreview(previewData)
      })
      .catch((err) => setError(err.message))
  }, [id])

  async function handleAsk(event) {
    event.preventDefault()
    const q = question.trim()
    if (!q || asking) return

    setQuestion('')
    setAsking(true)
    setThread((current) => [...current, { question: q, pending: true }])

    try {
      const result = await api.askDocument(id, q)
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
    return (
      <div className="status-text">
        <p>This document doesn't exist (it may have been deleted).</p>
        <Link to="/documents" className="btn btn-primary">Back to documents</Link>
      </div>
    )
  }
  if (!document) return <p className="status-text">Loading…</p>

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2>{document.fileName}</h2>
        <span className="tag">{document.fileType.toUpperCase()}</span>
      </div>

      {document.summary && (
        <div className="ai-summary-box">
          <span className="ai-label">AI summary</span>
          <p>{document.summary}</p>
        </div>
      )}

      {preview && (
        <details className="preview-box">
          <summary>
            Extracted text preview ({document.textLength.toLocaleString()} characters
            {preview.truncated ? ', showing first 2,000' : ''})
          </summary>
          <pre className="preview-text">{preview.preview}</pre>
        </details>
      )}

      <section className="ask-section">
        <h3>Ask AI about this document</h3>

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

export default DocumentDetail
