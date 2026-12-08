# SCRIPTORIA
**Generative AI-Powered Film Pre-Production System**

> *"Your Story. Our Intelligence."* — From Imagination to Production.

Scriptoria is an integrated, AI-powered film pre-production workspace that transforms simple creative movie ideas into structured, connected, and editable film development documents: stories, character profiles, screenplays, scene breakdowns, production plans, shooting schedules, estimated budgets, and exportable PDFs.

## Tech Stack
- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Lucide React
- **Backend (Phase 2+):** Python, Flask, Flask-CORS, Flask-SQLAlchemy, ReportLab
- **Database (Phase 2+):** SQLite3
- **Generative AI (Phase 3+):** Groq Cloud API
- **RAG & Vector DB (Phase 7):** ChromaDB + Hugging Face `sentence-transformers/all-MiniLM-L6-v2`

## Project Structure
```
scriptoria/
├── frontend/          # React + Vite + Tailwind CSS application
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       └── utils/
├── backend/           # Flask REST API, SQLAlchemy models, AI & RAG services (Phase 2+)
├── docs/              # Architecture and API documentation
├── .gitignore
└── README.md
```

## Getting Started (Phase 1 – Frontend)

### Prerequisites
- Node.js 18+ (tested on Node v24.18.0)
- npm 9+ (tested on npm 11.16.0)
- Python 3.10+ (for Phase 2+)

### Run the Frontend
```bash
cd frontend
npm install
npm run dev
```

### Build for Production
```bash
cd frontend
npm run build
```

## Getting Started (Phase 2 – Backend & SQLite)

### Setup Python Environment
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python run.py
```

### Run Backend Tests
```bash
cd backend
venv\Scripts\pytest.exe -v
```

## Development Phases
- **Phase 1:** Project Setup & Complete Frontend UI (Completed)
- **Phase 2:** Python Flask Backend & SQLite Database (Completed)
- **Phase 3:** Groq Cloud API Integration (Completed)
- **Phase 4:** AI Story Generation Module (Completed)
- **Phase 5:** AI Character Generation Module (Completed)
- **Phase 6:** AI Screenplay & Scene Generation (Completed)
- **Phase 7:** ChromaDB & Hugging Face RAG Story Assistant (Completed)
- **Phase 8:** AI Production Planning, Schedule & Budget Modules (Completed)
- **Phase 9:** PDF Export (ReportLab) & Complete Testing (Completed)
- **Phase 10:** Production Deployment (Vercel + Gunicorn) (Completed)

## Production Deployment

### Frontend (Vercel)
1. Import `frontend/` in Vercel (Framework: Vite, Build Command: `npm run build`, Output Directory: `dist`).
2. Set environment variable `VITE_API_BASE_URL` to your deployed backend URL (e.g. `https://your-backend.onrender.com/api`).
3. `frontend/vercel.json` handles SPA client-side routing rewrites.

### Backend (Gunicorn)
1. Deploy `backend/` to a Python host with **persistent disk storage** for `instance/scriptoria.db` and `CHROMA_PERSIST_DIR`.
2. Set `SECRET_KEY`, `GROQ_API_KEY`, `CORS_ORIGINS` (your Vercel URL), `DATABASE_URL`, and `CHROMA_PERSIST_DIR`.
3. Start command (configured in `backend/Procfile`):
   ```bash
   gunicorn --bind 0.0.0.0:$PORT --workers 2 --timeout 120 wsgi:app
   ```

## Documentation
- [System Architecture](docs/architecture.md)
- [REST API Reference](docs/api_reference.md)
- **Phase 3:** Groq Cloud API Integration
- **Phase 4:** AI Story Generation Module
- **Phase 5:** AI Character Generation Module
- **Phase 6:** AI Screenplay & Scene Generation
- **Phase 7:** ChromaDB & Hugging Face RAG Story Assistant
- **Phase 8:** AI Production Planning, Schedule & Budget Modules
- **Phase 9:** PDF Export (ReportLab) & Complete Testing
- **Phase 10:** Production Deployment (Vercel + Gunicorn)
