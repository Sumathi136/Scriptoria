# SCRIPTORIA

### Generative AI-Powered Film Pre-Production System

> **Your Story. Our Intelligence.** --- From Imagination to Production.

**Scriptoria** is a web-based, AI-powered film pre-production workspace.
It helps filmmakers, students, and creative teams turn an initial movie
idea into an organized set of editable pre-production materials.

Instead of managing each document separately, users can develop a
project in one place: generate a story, create characters, draft a
screenplay, break it into scenes, plan production, prepare a shooting
schedule, estimate a budget, and export project documents as PDFs.

## Live Project

-   **Live website:** https://scriptoria-2.onrender.com
-   **Backend API:** https://scriptoria-1.onrender.com
-   **Backend health check:**
    https://scriptoria-1.onrender.com/api/health
-   **GitHub repository:** https://github.com/Sumathi136/Scriptoria

The website and source code are publicly accessible. The backend
health-check URL can be used to check whether the API is responding.

> **Free-hosting note:** The application is deployed using free hosting
> services. The backend may take some time to wake up after inactivity.
> Free hosting also has memory, usage, and storage limitations, so
> availability and performance are not guaranteed.

## What Scriptoria Does

Scriptoria brings several film-development activities into a connected
workflow:

  -----------------------------------------------------------------------
  Module                              Purpose
  ----------------------------------- -----------------------------------
  Project workspace                   Create and manage film projects.

  AI Story Generator                  Develop a story concept, logline,
                                      synopsis, narrative arc, conflict,
                                      and themes.

  Character Generator                 Create character profiles for a
                                      film project.

  Screenplay Editor                   Generate and work with screenplay
                                      content.

  Scene Breakdown                     Organize screenplay content into
                                      individual scenes and production
                                      details.

  AI Story Assistant                  Ask questions about project
                                      material using the project's
                                      indexed content.

  Production Planner                  Organize production requirements
                                      and planning information.

  Shooting Schedule                   Arrange scenes into planned shoot
                                      days.

  Budget Planner                      Prepare estimated production budget
                                      information.

  PDF Export                          Export supported project documents
                                      and reports.
  -----------------------------------------------------------------------

Generated content is intended to be reviewed and edited by the user.
AI-generated material should be treated as a draft, not as a substitute
for creative or production decisions.

## Technology Stack

### Frontend

-   React.js
-   Vite
-   Tailwind CSS
-   React Router DOM
-   Axios
-   Lucide React

### Backend

-   Python
-   Flask
-   Flask-CORS
-   Flask-SQLAlchemy
-   Gunicorn
-   ReportLab for PDF generation

### Database and AI

-   **Database:** SQLITE Database through Neon PostgreSQL for the deployed application.
-   **Generative AI:** Groq Cloud API.
-   **Project knowledge retrieval:** ChromaDB with lightweight
    hash-based text embeddings.

The repository's earlier development documentation referred to SQLite
and Hugging Face Sentence Transformers. The deployed version has since
been updated: it uses a Neon PostgreSQL database and a lightweight
hash-embedding approach for project retrieval. The current deployment
uses Render for the frontend and backend, rather than the earlier Vercel
deployment instructions.

## Application Architecture

``` text
User
 |
 v
React + Vite Frontend
(Render static site)
 |
 | HTTPS requests
 v
Flask REST API
(Render web service)
 |
 +---- Groq Cloud API
 |       AI story and content generation
 |
 +---- SQLITE
 |       User and project application data
 |
 +---- ChromaDB
         Project-content retrieval for the AI Story Assistant
```

The frontend communicates with the Flask backend through API requests.
The backend handles application logic, database operations, AI requests,
project retrieval, and PDF generation.

## Project Structure

``` text
Scriptoria/
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── package.json
│   └── ...
├── backend/
│   ├── app/
│   │   ├── services/
│   │   └── ...
│   ├── requirements.txt
│   ├── Dockerfile
│   └── ...
├── docs/
│   ├── architecture.md
│   └── api_reference.md
└── README.md
```

*The structure above highlights the main project areas. Individual files
and folders may change as development continues.*

## Running the Project Locally

### Prerequisites

Install the following before starting:

-   Git
-   Node.js and npm
-   Python 3.10 or later
-   A Groq API key for AI-powered features
-   A SQLITE database URL, if you want to use PostgreSQL store  locally

### 1. Clone the repository

``` bash
git clone https://github.com/Sumathi136/Scriptoria.git
cd Scriptoria
```

### 2. Start the frontend

Open PowerShell or a terminal:

``` powershell
cd frontend
npm install
```

Create a `.env` file inside the `frontend` folder and set the backend
API URL:

``` env
VITE_API_BASE_URL=http://127.0.0.1:5000/api
```

Start the Vite development server:

``` powershell
npm run dev
```

Vite will display the local website address in the terminal, commonly
`http://localhost:5173`.

### 3. Start the backend

Open a **second** PowerShell or terminal window:

``` powershell
cd Scriptoria\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `.env` file in the backend folder. Add the configuration values
required by your local setup:

``` env
SECRET_KEY=replace_with_a_long_random_secret
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL_CREATIVE=openai/gpt-oss-120b
GROQ_MODEL_FAST=openai/gpt-oss-20b
CHROMA_PERSIST_DIR=./chroma_db
CORS_ORIGINS=http://localhost:5173
```

Use your own credentials. Do not commit `.env` files, API keys, database
passwords, or other secrets to GitHub.

Start the backend using the project's configured entry point:

``` powershell
python run.py
```

If your local setup uses a different entry point, follow the backend
startup configuration in the repository.

## Production Deployment

The current public deployment uses:

  Component                 Hosting / Service
  ------------------------- ---------------------------------
  Frontend                  Render Static Site
  Backend                   Render Web Service
  Relational database       SQLITE3
  Generative AI             Groq Cloud API
  Project retrieval store   ChromaDB on the backend service

The frontend is configured to call the deployed backend using the
`VITE_API_BASE_URL` environment variable.

### Deployment configuration overview

**Frontend** - Root directory: `frontend` - Build command:
`npm ci && npm run build` - Publish directory: `dist` - Environment
variable: `VITE_API_BASE_URL=https://scriptoria-1.onrender.com/api`

**Backend** - Root directory: `backend` - Deployment: Docker-based
Render web service - Required configuration includes the database URL,
secret key, Groq API key, allowed frontend origin, and ChromaDB
persistence directory.

Deployment environment variables must be configured privately in the
hosting provider. Never put secret values in this README.

### Important hosting limitations

The current deployment uses free-tier resources. In particular:

-   A free web service may sleep after inactivity and take time to
    respond to the first request.
-   Available memory and compute are limited.
-   The backend's local filesystem is not guaranteed to persist across
    restarts or redeployments on free hosting. Application records
    stored in Neon are separate from local ChromaDB files.
-   The lightweight hash-based retrieval method reduces memory use, but
    it is not equivalent to a large semantic embedding model.
-   The application has not been load-tested to establish support for a
    specific number of simultaneous users.

These limitations should be considered when evaluating the hosted
demonstration.

## Development Progress

The project has been developed through the following major stages:

1.  Frontend setup and user interface.
2.  Flask backend and application data models.
3.  Groq API integration.
4.  AI story generation.
5.  AI character generation.
6.  Screenplay and scene generation.
7.  Project-based AI Story Assistant and retrieval.
8.  Production planning, shooting schedule, and budget modules.
9.  PDF export and feature testing.
10. Public deployment of the frontend and backend.

## Testing and Demonstrated Features

The following application workflows have been exercised during project
testing:

-   User login and project loading.
-   Story generation.
-   Character generation.
-   Screenplay generation.
-   Scene breakdown generation.
-   Production planning.
-   Shooting schedule generation.
-   Budget module access.
-   Project-based AI Story Assistant query.
-   PDF export for story documents, production plans, screenplays,
    character profiles, scene breakdowns, shooting schedules, and budget
    reports.

Testing confirms that these workflows responded in the tested
environment. It does not represent a formal security audit, independent
quality assessment, or large-scale performance/load test.

## Future Enhancements

Possible future improvements include:

-   Real-time collaboration for multiple members of a film team.
-   More advanced semantic search and project memory.
-   Persistent storage for uploaded and indexed project assets.
-   Improved analytics, error reporting, and administrative monitoring.
-   More detailed budget templates and production reports.
-   Performance optimization and load testing for larger groups of
    users.
-   Additional export formats and integrations with production
    workflows.

## Documentation

Project documentation is available in the repository:

-   [System Architecture](docs/architecture.md)
-   [REST API Reference](docs/api_reference.md)

For the source code and latest project updates, visit the [Scriptoria
GitHub repository](https://github.com/Sumathi136/Scriptoria).

## Project Links

-   **Open the application:** https://scriptoria-2.onrender.com
-   **View the source code:** https://github.com/Sumathi136/Scriptoria
-   **Check backend status:**
    https://scriptoria-1.onrender.com/api/health

------------------------------------------------------------------------

**Scriptoria --- Your Story. Our Intelligence.**
