# SCRIPTORIA — REST API Reference

Base URL: `/api` (all endpoints except `/api/health`, `/api/auth/register`, and `/api/auth/login` require `Authorization: Bearer <token>`).

## Health & AI Status
- `GET /` — Root service status
- `GET /api/health` — Backend health check
- `GET /api/ai/status` — Groq configuration status & active model IDs
- `POST /api/ai/test` — Live Groq Cloud connectivity & model catalog check

## Authentication
- `POST /api/auth/register` — `{ name, email, password }`
- `POST /api/auth/login` — `{ email, password }`
- `GET /api/auth/me` — Current authenticated user

## Projects & Modules CRUD
- `GET /api/projects` | `POST /api/projects`
- `GET /api/projects/<id>` | `PUT /api/projects/<id>` | `DELETE /api/projects/<id>`
- `GET /api/projects/<id>/story` | `PUT /api/projects/<id>/story`
- `GET /api/projects/<id>/characters` | `POST /api/projects/<id>/characters`
- `PUT /api/characters/<id>` | `DELETE /api/characters/<id>`
- `GET /api/projects/<id>/screenplay` | `POST /api/projects/<id>/scenes`
- `PUT /api/scenes/<id>` | `DELETE /api/scenes/<id>`
- `GET /api/projects/<id>/production` | `PUT /api/projects/<id>/production`
- `PUT /api/projects/<id>/schedule`
- `GET /api/projects/<id>/chat`

## Generative AI Endpoints
- `POST /api/generate/story` — `{ projectId, action, storyIdea, customInstruction }`
- `POST /api/generate/characters` — `{ projectId, roleCount, focusNotes, replaceExisting }`
- `POST /api/generate/characters/<id>/regenerate` — `{ instruction }`
- `POST /api/generate/screenplay` (and `/api/generate/scenes`) — `{ projectId, batchSize, format, instructions }`
- `POST /api/generate/dialogue` — `{ sceneId, mode, instruction }`
- `POST /api/generate/production` — `{ projectId }`
- `POST /api/generate/schedule` — `{ projectId, constraints }`
- `POST /api/generate/budget` — `{ projectId, currency, productionDays }`

## RAG Assistant & PDF Export
- `POST /api/projects/<id>/assistant/index` — Index project documents in ChromaDB
- `POST /api/projects/<id>/assistant/chat` — `{ message }`
- `GET /api/projects/<id>/export/<doc_type>` — `story | characters | screenplay | scenes | production | schedule | budget`
