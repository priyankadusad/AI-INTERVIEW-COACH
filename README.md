# AI Interview Coach — Monorepo

Interactive mock interview and campus placement preparation platform for final-year engineering students.

## Architecture
- `/frontend` — React (Vite), Tailwind CSS, Lucide React, Axios, React Context API
- `/backend` — FastAPI, Uvicorn, Pydantic v2, SQLAlchemy (SQLite), Honest 4-State Evaluation Engine

## Local Run Instructions

### 1. Start the FastAPI Backend (`http://localhost:8000`)
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Start the React Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

### 3. Connect Frontend to Live FastAPI Backend
1. Open the app in your browser (`http://localhost:5173`).
2. Click **API Config** in the top bar.
3. Toggle **Use Mock Engine** off (`USE_MOCK = false`) and verify `http://localhost:8000/api` health check passes.
