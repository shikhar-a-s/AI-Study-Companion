# AI Study Companion

<div align="center">

![Banner](https://img.shields.io/badge/SDG%204-Quality%20Education-blue?style=for-the-badge)
![Python](https://img.shields.io/badge/Python-3.10+-green?style=for-the-badge&logo=python)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi)
![Gemini](https://img.shields.io/badge/Google_Gemini-AI-4285F4?style=for-the-badge&logo=google)

**A production-quality AI learning assistant that answers questions specifically from your course materials using Retrieval Augmented Generation (RAG)**

*VII Semester CSE Major Project — REVA University*

</div>

---

## 📚 Project Introduction

Students often struggle to revise large volumes of academic material because traditional notes are static, difficult to search, and time-consuming to understand. Generic AI chatbots provide answers that may not match specific course materials.

This application solves that problem by implementing **Retrieval Augmented Generation (RAG)** — an AI technique that grounds answers in your actual uploaded documents, ensuring every response is relevant to your specific course content.

### Key Features

- 📄 **PDF Upload & Processing** — Upload multiple PDFs, extract text, preserve page numbers
- 🤖 **RAG-Powered AI Tutor** — Ask questions, get answers with page citations from your documents
- 📝 **Smart Summaries** — Generate short, detailed, chapter-wise, and exam-focused summaries
- 🎯 **AI Quiz Generator** — MCQ, True/False, Fill-in-blank with auto-scoring
- 🃏 **Puzzles & Flashcards** — Interactive learning activities
- 📊 **Learning Progress** — Track quiz scores, activity, and improvement over time

---

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, Framer Motion |
| **Backend** | Python 3.10+, FastAPI, SQLAlchemy, SQLite |
| **AI** | Google Gemini API (gemini-2.0-flash), google-genai SDK |
| **Embeddings** | Sentence Transformers (all-MiniLM-L6-v2) — **local, free** |
| **Vector DB** | ChromaDB — **local, free** |
| **PDF Processing** | PyMuPDF, LangChain Text Splitters |

---

## 🏗️ System Architecture

```
Student Browser
     │
     ▼
React Frontend (Vite, port 5173)
     │  HTTP REST
     ▼
FastAPI Backend (Uvicorn, port 8000)
     │
     ├── PDF Processing (PyMuPDF)
     │       │
     │       ▼
     │   Text Chunks with Page Metadata
     │       │
     │       ▼
     ├── Sentence Transformers (local embeddings)
     │       │
     │       ▼
     ├── ChromaDB (vector storage & search)
     │       │
     │       ▼
     └── Google Gemini API
             │
             ▼
     Contextual Answer + Page Citations
             │
             ▼
     React Frontend (displayed to student)
```

---

## ⚙️ Prerequisites

Before starting, ensure you have:

- **Python 3.10 or higher** — [Download](https://www.python.org/downloads/)
  - To check: `python --version`
- **Node.js 18 or higher** — [Download](https://nodejs.org/)
  - To check: `node --version`
- **Git** — [Download](https://git-scm.com/)
- **A Gemini API Key** — See instructions below

---

## 🔑 Getting a Gemini API Key (Free)

1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click **"Get API key"** in the top left
4. Click **"Create API key"**
5. Copy the generated key (starts with `AIza...`)
6. Keep this key safe — you'll add it to the `.env` file

> **Free Tier**: The Gemini API has a generous free tier (15 requests/min, 1 million tokens/day on `gemini-2.0-flash`). This project is designed to stay within free tier limits.

---

## 🚀 Installation & Setup

### Option 1: Automatic (Recommended)

Run the startup script which handles everything:

```bash
# Windows
start.bat
```

This script will:
1. Check Python and Node versions
2. Create a virtual environment
3. Install backend dependencies
4. Install frontend dependencies
5. Start both servers

### Option 2: Manual Setup

#### Step 1: Clone / Navigate to the project

```bash
cd "AI study companion"
```

#### Step 2: Set up the environment file

```bash
# Copy the example env file
copy .env.example backend\.env
```

Then open `backend\.env` in a text editor and replace `your_gemini_api_key_here` with your actual Gemini API key.

#### Step 3: Set up the backend

```bash
cd backend

# Create a virtual environment
python -m venv venv

# Activate it (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

cd ..
```

> **Note**: The first run will download the Sentence Transformers model (~90MB). This only happens once.

#### Step 4: Set up the frontend

```bash
cd frontend
npm install
cd ..
```

#### Step 5: Create data directories

```bash
mkdir data\uploads
mkdir data\chroma_db
```

---

## ▶️ Running the Application

### Start Backend (Terminal 1)

```bash
cd backend
venv\Scripts\activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Start Frontend (Terminal 2)

```bash
cd frontend
npm run dev
```

### Access the Application

Open your browser and go to: **http://localhost:5173**

---

## 📡 API Documentation

Once the backend is running, visit:
- **Interactive Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/documents/upload` | Upload a PDF |
| GET | `/api/documents` | List all documents |
| DELETE | `/api/documents/{id}` | Delete a document |
| POST | `/api/chat` | RAG chat query |
| GET | `/api/chat/history` | Get chat history |
| POST | `/api/summaries/generate` | Generate summary |
| POST | `/api/quizzes/generate` | Generate quiz |
| POST | `/api/quizzes/submit` | Submit quiz answers |
| GET | `/api/quizzes/history` | Quiz history |
| POST | `/api/puzzles/generate` | Generate puzzles/flashcards |
| GET | `/api/progress` | Learning progress stats |

---

## 🧪 Testing

### Run Backend Tests

```bash
cd backend
venv\Scripts\activate
python -m pytest tests/ -v
```

### Manual API Testing (Postman)

Import the API base URL `http://localhost:8000` and test:

1. **Health Check**: `GET /api/health` → Should return `{"status": "ok"}`
2. **Upload PDF**: `POST /api/documents/upload` with form-data, key `file`, value = any PDF
3. **List Documents**: `GET /api/documents` → Should show uploaded document
4. **Ask Question**: `POST /api/chat` with body `{"question": "explain the main topic", "document_ids": [], "session_id": "test123"}`

---

## 🔬 RAG vs Standard AI — Comparison

| Scenario | Standard AI | RAG (This App) |
|----------|------------|----------------|
| "Explain cloud computing" | Generic internet answer | Answer from YOUR lecture notes |
| Source citation | None | "From: Chapter2.pdf, Page 15" |
| Exam relevance | Low — may cover irrelevant content | High — grounded in your syllabus |
| Hallucination risk | High | Low — grounded in real documents |
| Personalization | None | 100% based on your materials |

---

## 🌐 SDG 4 — Quality Education

This project supports **UN Sustainable Development Goal 4: Quality Education** by:

- **Personalized Learning**: AI adapts to each student's specific course materials
- **Accessibility**: Makes complex academic content easily queryable
- **Efficiency**: Reduces revision time through intelligent summarization
- **Active Learning**: Quizzes and flashcards promote retention over passive reading
- **Equity**: Free, local AI tools ensure no cost barrier to quality learning assistance

---

## 📁 Project Structure

```
AI-Course-Learning-Assistant/
├── frontend/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/             # 8 application pages
│   │   ├── services/          # API communication layer
│   │   ├── context/           # React context (theme)
│   │   └── hooks/             # Custom React hooks
│   └── package.json
│
├── backend/                   # FastAPI Python backend
│   ├── app/
│   │   ├── main.py            # App entry point
│   │   ├── config.py          # Environment configuration
│   │   ├── routes/            # API endpoint handlers
│   │   ├── services/          # Business logic layer
│   │   ├── models/            # Data models
│   │   ├── database/          # SQLite setup
│   │   └── rag/               # Embeddings + ChromaDB
│   ├── tests/                 # pytest test suite
│   └── requirements.txt
│
├── data/
│   ├── uploads/               # Stored PDF files
│   └── chroma_db/             # ChromaDB vector store
│
├── .env.example               # Environment template
├── .gitignore
├── start.bat                  # One-click launcher
└── README.md
```

---

## 🔮 Future Enhancements

- User authentication (JWT)
- Multiple courses / namespaces
- Voice input for questions
- Personalized learning recommendations based on quiz performance
- Export quiz results as PDF
- Collaborative study sessions
- Mobile app (React Native)

---

## 📋 Troubleshooting

### "GEMINI_API_KEY not found"
→ Ensure `backend/.env` exists and contains your API key.

### "Module not found" errors
→ Ensure virtual environment is activated: `venv\Scripts\activate`

### "Port already in use"
→ Change port: `uvicorn app.main:app --port 8001`

### First run is slow
→ Sentence Transformers model downloads ~90MB on first run. Subsequent runs are fast.

### Scanned PDFs return no text
→ Scanned PDFs require OCR (Optical Character Recognition). Use a tool like Adobe Acrobat or Tesseract to convert to searchable PDF first.

---

## 👨‍💻 Development Team

**Institution**: REVA University, Bengaluru  
**Program**: B.Tech Computer Science Engineering, VII Semester  
**Academic Year**: 2025–2026  
**Subject**: Major Project Phase I  

---

*Built with ❤️ for quality education*
