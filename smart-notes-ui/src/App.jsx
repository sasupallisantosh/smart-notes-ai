import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import NotesList from './pages/NotesList'
import NoteEditor from './pages/NoteEditor'
import NoteDetail from './pages/NoteDetail'
import DocumentsList from './pages/DocumentsList'
import DocumentDetail from './pages/DocumentDetail'
import './App.css'

// App owns the routing: which URL renders which page component.
function App() {
  return (
    <BrowserRouter>
      <header className="app-header">
        <Link to="/" className="app-title">
          Smart Notes AI
        </Link>
        <nav className="app-nav">
          <Link to="/documents" className="nav-link">Documents</Link>
          <Link to="/notes/new" className="btn btn-primary">
            + New Note
          </Link>
        </nav>
      </header>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<NotesList />} />
          <Route path="/notes/new" element={<NoteEditor />} />
          <Route path="/notes/:id" element={<NoteDetail />} />
          <Route path="/notes/:id/edit" element={<NoteEditor />} />
          <Route path="/documents" element={<DocumentsList />} />
          <Route path="/documents/:id" element={<DocumentDetail />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
