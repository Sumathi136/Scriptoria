# SCRIPTORIA — System Architecture

## Overview
Scriptoria is a full-stack Generative AI film pre-production platform:
- **Frontend:** React + Vite + Tailwind CSS (`frontend/`)
- **Backend:** Python Flask REST API (`backend/`)
- **Database:** SQLite3 via Flask-SQLAlchemy (`backend/instance/scriptoria.db`)
- **Generative AI:** Groq Cloud SDK (`backend/app/services/groq_service.py`)
- **RAG & Vector Store:** ChromaDB + Hugging Face `sentence-transformers/all-MiniLM-L6-v2` (`backend/app/services/rag_service.py`)
- **PDF Export:** ReportLab (`backend/app/services/pdf_service.py`)

## Data & Security Isolation
1. **Authentication:** Passwords hashed with Werkzeug (`generate_password_hash`). Stateless signed tokens via `itsdangerous.URLSafeTimedSerializer`.
2. **Project Ownership:** Every `/api/projects/<id>` and module endpoint enforces `project.user_id == g.current_user.id` (returns `403` otherwise).
3. **RAG Isolation:** ChromaDB queries filter strictly by `where={"project_id": str(project_id)}` so Project A never retrieves Project B's embeddings.
4. **Credential Safety:** `GROQ_API_KEY` and `SECRET_KEY` remain exclusively on the backend.
