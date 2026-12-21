# Smart Notes AI

A full-stack AI-powered notes app: create notes, and AI automatically summarizes and tags them. Ask questions about your notes in natural language.

**Portfolio project — built to demonstrate .NET + React + LLM API integration.**

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | .NET 9 Web API, EF Core, SQLite |
| Frontend | React (Vite), React Router |
| AI | OpenAI API (abstracted behind `IAiService`) |
| Auth | JWT (planned) |

## Project Structure

```
SmartNotes.Api/     # .NET Web API backend
smart-notes-ui/     # React frontend (Vite)
```

## Prerequisites

- [.NET 9 SDK](https://dotnet.microsoft.com/download)
- [Node.js LTS](https://nodejs.org)
- An OpenAI API key — **never commit it** (use user-secrets or env variables)

## Opening in Visual Studio

Open `SmartNotes.sln` — it contains the API project. Run it with F5 and the backend starts with Swagger. The React frontend is not a .NET project; open the `smart-notes-ui` folder in VS Code alongside (or use Visual Studio's "Open Folder" for it).

## Running locally

### Backend
```bash
cd SmartNotes.Api
dotnet user-secrets set "OpenAI:ApiKey" "your-key-here"
dotnet run
```
API runs at `https://localhost:7xxx` (check console output). Swagger UI at `/swagger`.

### Frontend
```bash
cd smart-notes-ui
npm install
npm run dev
```
UI runs at `http://localhost:5173`.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/notes` | List all notes |
| GET | `/api/notes/{id}` | Get one note |
| POST | `/api/notes` | Create note (AI auto-summarizes + tags) |
| PUT | `/api/notes/{id}` | Update note (re-runs AI if content changed) |
| DELETE | `/api/notes/{id}` | Delete note |
| POST | `/api/notes/{id}/ask` | Ask AI a question about the note |

Database: SQLite (`notes.db` auto-created on first run — zero setup).

## Documents feature

Upload PDF, DOCX, XLSX or CSV files (up to 10 MB): the backend extracts the text (PdfPig / OpenXML / ClosedXML), AI summarizes it, and you can ask questions about the document content (`POST /api/documents/{id}/ask`).

Known limit: very large documents are truncated for the AI prompt — chunked retrieval (RAG) is the natural follow-up upgrade and a great interview topic.

## Roadmap

- [x] Project scaffold
- [x] Notes CRUD API (EF Core + SQLite)
- [x] AI auto-summarize on save
- [x] AI auto-tagging
- [x] "Ask AI" Q&A per note
- [ ] JWT authentication
- [ ] React UI: notes list, editor, ask-AI panel
- [x] Document upload + AI Q&A (PDF/DOCX/XLSX/CSV)
- [ ] Deploy: Azure App Service + Vercel

## Design notes

The AI provider is abstracted behind an `IAiService` interface — OpenAI today, but Azure OpenAI or Claude can be swapped in without touching the rest of the codebase.
