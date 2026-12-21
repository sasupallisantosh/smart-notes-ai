import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import NotesList from './pages/NotesList'
import NoteEditor from './pages/NoteEditor'
import NoteDetail from './pages/NoteDetail'
import './App.css'

// App owns the routing: which URL renders which page component.
function App() {
  return (
    <BrowserRouter>
      <header className="app-header">
        <Link to="/" className="app-title">
          Smart Notes AI
        </Link>
        <Link to="/notes/new" className="btn btn-primary">
          + New Note
        </Link>
      </header>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<NotesList />} />
          <Route path="/notes/new" element={<NoteEditor />} />
          <Route path="/notes/:id" element={<NoteDetail />} />
          <Route path="/notes/:id/edit" element={<NoteEditor />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
