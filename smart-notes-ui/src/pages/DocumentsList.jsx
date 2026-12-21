import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'

// The documents page: upload files and browse what was uploaded.
//
// React concepts demonstrated here:
// - useRef: accessing a hidden file input element directly
// - FormData file upload (in api.js) — different from JSON requests
// - upload progress state machine: idle → uploading → done/error
function DocumentsList() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const fileInputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    api
      .listDocuments()
      .then(setDocuments)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleFilePicked(event) {
    const file = event.target.files[0]
    if (!file) return

    setUploading(true)
    setUploadError(null)
    try {
      const uploaded = await api.uploadDocument(file)
      // Add the new document to the top of the list without refetching.
      setDocuments((current) => [uploaded, ...current])
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
      // Reset the input so picking the same file again still fires onChange.
      event.target.value = ''
    }
  }

  async function handleDelete(event, id) {
    event.stopPropagation()
    if (!window.confirm('Delete this document?')) return

    try {
      await api.deleteDocument(id)
      setDocuments((current) => current.filter((d) => d.id !== id))
    } catch (err) {
      alert(`Delete failed: ${err.message}`)
    }
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div>
      <div className="page-header">
        <h2>Documents</h2>
        <button
          className="btn btn-primary"
          onClick={() => fileInputRef.current.click()}
          disabled={uploading}
        >
          {uploading ? 'Uploading & analyzing…' : '+ Upload document'}
        </button>
        {/* Hidden input — the styled button above triggers it via ref */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.xlsx,.csv"
          onChange={handleFilePicked}
          style={{ display: 'none' }}
        />
      </div>

      <p className="hint-text">Supports PDF, DOCX, XLSX, CSV up to 10 MB. Text is extracted, AI summarizes it, and you can ask questions about the content.</p>

      {uploadError && <p className="status-text error">Upload failed: {uploadError}</p>}
      {loading && <p className="status-text">Loading…</p>}
      {error && <p className="status-text error">Failed to load: {error}</p>}

      {!loading && !error && documents.length === 0 && (
        <p className="status-text">No documents yet — upload your first file above.</p>
      )}

      <div className="notes-grid">
        {documents.map((doc) => (
          <div key={doc.id} className="note-card" onClick={() => navigate(`/documents/${doc.id}`)}>
            <div className="note-card-header">
              <h3>{doc.fileName}</h3>
              <button className="btn-icon" onClick={(e) => handleDelete(e, doc.id)} title="Delete">
                ×
              </button>
            </div>

            <div className="tag-row">
              <span className="tag">{doc.fileType.toUpperCase()}</span>
              <span className="tag">{formatSize(doc.fileSizeBytes)}</span>
            </div>

            {doc.summary && <p className="note-summary">{doc.summary}</p>}

            <p className="note-date">
              {new Date(doc.uploadedAt).toLocaleDateString(undefined, {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
              })}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DocumentsList
