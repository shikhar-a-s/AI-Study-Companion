# Architecture Diagram

The AI Course Learning Assistant is a local web application with a React and Vite frontend and a Python FastAPI backend. Documents are stored on disk, metadata and learning activity are stored in SQLite, document chunks are embedded locally and indexed in ChromaDB, and Gemini provides generated summaries and learning content.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
~~~mermaid
flowchart TD
    subgraph Client["Client Layer"]
        Browser["Web Browser"]
        ReactApp["React and Vite UI"]
        ApiClient["Axios API Client"]
    end
    subgraph Backend["Application Layer - FastAPI"]
        ApiApp["FastAPI Application"]
        DocumentsApi["Document and Summary Routes"]
        FeatureApis["Chat Quiz Puzzle Progress Routes"]
        Processor["Document Processing"]
        Rag["RAG Services"]
        AiService["Gemini Service"]
    end
    subgraph Data["Data Layer"]
        SqlAlchemy["SQLAlchemy ORM"]
        Sqlite[("SQLite Database")]
        Files[("Local Upload Files")]
        Embedder["Sentence Transformers"]
        Chroma[("ChromaDB Vector Store")]
    end
    subgraph External["External Services"]
        Gemini["Google Gemini API"]
    end

    Browser -->|"loads application"| ReactApp
    ReactApp -->|"HTTP and JSON"| ApiClient
    ApiClient -->|"REST requests"| ApiApp
    ApiApp -->|"routes requests"| DocumentsApi
    ApiApp -->|"routes requests"| FeatureApis
    DocumentsApi -->|"extracts and chunks"| Processor
    DocumentsApi -->|"persists metadata"| SqlAlchemy
    DocumentsApi -->|"stores source files"| Files
    Processor -->|"creates text chunks"| Embedder
    Embedder -->|"writes vectors"| Chroma
    FeatureApis -->|"retrieves context"| Rag
    Rag -->|"queries vectors"| Chroma
    FeatureApis -->|"generates learning content"| AiService
    DocumentsApi -->|"generates summaries"| AiService
    AiService -->|"model requests"| Gemini
    SqlAlchemy -->|"SQL operations"| Sqlite
    ApiApp -->|"startup initialization"| Sqlite
~~~

### End-to-End Runtime Flow

1. The browser loads the Vite-served React single-page application. `MainLayout` renders the shared header and sidebar, while the current routes expose the PDF summarizer and document management screens.
2. The frontend calls the Axios client under the `/api` base path. Vite development configuration proxies those requests to the FastAPI backend.
3. During startup, FastAPI creates the upload and ChromaDB directories and initializes SQLite tables through SQLAlchemy.
4. On upload, the document route validates the PDF extension and size, writes the file to local storage, and creates a `processing` document record.
5. The document processor extracts PDF text page by page and splits it into overlapping chunks. Each chunk retains document and page metadata for later citations.
6. Sentence Transformers generates normalized `all-MiniLM-L6-v2` vectors. ChromaDB stores the vectors, text, and metadata in the persistent `course_materials` collection. The document record becomes `ready`.
7. For summarization, the backend loads indexed document chunks, falls back to direct PDF extraction if necessary, and sends the selected summary prompt to Gemini.
8. The chat, quiz, and puzzle route modules follow the same retrieval-augmented pattern: retrieve document context from ChromaDB, call Gemini for generated content, and persist relevant activity or results in SQLite.
9. The progress route aggregates SQLite records for document counts, chat counts, quiz scores, recent activity, and score history.
10. JSON responses return through Axios to React, which renders summaries, document status, errors, and learning results.

### Technology Stack Summary

| Layer | Technology | Version | Purpose |
|---|---|---:|---|
| Frontend | React | 18.3.1 | Single-page user interface |
| Frontend | Vite | 5.3.1 | Development server and production bundler |
| Frontend | React Router | 6.23.1 | Client-side navigation |
| Frontend | Tailwind CSS | 3.4.4 | Styling and responsive layout |
| Frontend | Axios | 1.7.2 | REST API communication |
| Backend | Python FastAPI | 0.111 or newer | HTTP API and request validation |
| Backend | Uvicorn | 0.30 or newer | ASGI application server |
| Processing | PyMuPDF | 1.24.3 or newer | PDF text extraction |
| Processing | LangChain text splitters | 0.2.1 or newer | Overlapping document chunking |
| Embeddings | Sentence Transformers | 3.0.1 or newer | Local semantic embeddings |
| Vector store | ChromaDB | 0.5.3 or newer | Persistent vector indexing and search |
| Persistence | SQLAlchemy | 2.0.30 or newer | ORM and database access |
| Database | SQLite | Local runtime | Document and learning metadata |
| Generation | Google GenAI SDK | 1.0 or newer | Gemini summaries and generated content |
| Validation | Pydantic | 2.7.4 or newer | API request and response schemas |

### Data Storage & External Services

SQLite stores document metadata, chat messages, quiz sessions, and activity logs. Uploaded files are saved in the configured local upload directory, while ChromaDB persists the `course_materials` collection in the configured vector directory. Sentence Transformers runs locally for embedding generation. Gemini is the only external runtime service and is called for summaries, RAG answers, quizzes, and puzzles using the configured API key. No cache, message broker, or separate object-storage service is present.

### Key Architectural Decisions

- Uses a layered FastAPI design: route handlers coordinate SQLAlchemy, document processing, retrieval, and Gemini services rather than embedding all logic in the frontend.
- Uses a hybrid persistence model: relational SQLite records provide application state, local files preserve source documents, and ChromaDB provides semantic retrieval with page-level citation metadata.
- The repository contains route modules for chat, quizzes, puzzles, and progress, but `main.py` currently mounts only the document and summary routers. The frontend currently exposes only document and summary pages, so the additional modules are prepared capabilities rather than active UI flows until they are included in the application and navigation.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
~~~mermaid
flowchart LR
    subgraph PresentationLayer["Presentation"]
        cApp["App Router"]
        cLayout["Main Layout"]
        cSummaryPage["Summary Page"]
        cDocumentsPage["Documents Page"]
        cApi["Axios API Client"]
    end
    subgraph BusinessLayer["Business Logic"]
        cDocumentRoutes["Document Routes"]
        cSummaryRoutes["Summary Routes"]
        cFeatureRoutes["Feature Route Modules"]
        cProcessor["Document Processor"]
        cGemini["Gemini Service"]
        cEmbedding["Embedding Service"]
        cRetriever["Chroma Retriever"]
    end
    subgraph DataAccessLayer["Data Access"]
        cDbDependency["Database Session"]
        cModels["SQLAlchemy Models"]
        cVectorStore["Chroma Collection"]
        cFileStore["Upload Directory"]
    end
    subgraph InfraLayer["Infrastructure"]
        cFastApi["FastAPI Runtime"]
        cCors["CORS Middleware"]
        cConfig["Environment Settings"]
        cSqlite["SQLite File"]
        cGeminiApi["Google Gemini API"]
    end

    cApp -->|"renders"| cLayout
    cLayout -->|"contains"| cSummaryPage
    cLayout -->|"contains"| cDocumentsPage
    cSummaryPage -->|"calls"| cApi
    cDocumentsPage -->|"calls"| cApi
    cApi -->|"REST requests"| cFastApi
    cFastApi -->|"dispatches"| cDocumentRoutes
    cFastApi -->|"dispatches"| cSummaryRoutes
    cFastApi -->|"can dispatch"| cFeatureRoutes
    cDocumentRoutes -->|"uses"| cProcessor
    cDocumentRoutes -->|"uses"| cEmbedding
    cDocumentRoutes -->|"indexes"| cRetriever
    cSummaryRoutes -->|"reads chunks"| cRetriever
    cSummaryRoutes -->|"generates text"| cGemini
    cFeatureRoutes -->|"retrieves context"| cRetriever
    cFeatureRoutes -->|"generates content"| cGemini
    cProcessor -->|"creates chunks"| cEmbedding
    cEmbedding -->|"writes vectors"| cVectorStore
    cRetriever -->|"searches"| cVectorStore
    cDocumentRoutes -->|"writes metadata"| cDbDependency
    cSummaryRoutes -->|"reads metadata"| cDbDependency
    cFeatureRoutes -->|"writes results"| cDbDependency
    cDbDependency -->|"maps entities"| cModels
    cModels -->|"SQL operations"| cSqlite
    cDocumentRoutes -->|"writes files"| cFileStore
    cFastApi -.->|"configured by"| cConfig
    cFastApi -.->|"protects cross origin calls"| cCors
    cGemini -->|"calls"| cGeminiApi
~~~

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| `App` | Presentation | React router | Selects the active page and redirects unknown paths |
| `MainLayout` | Presentation | Layout component | Provides sidebar, header, and routed content outlet |
| `Summaries` | Presentation | Page component | Selects a PDF and requests a generated summary |
| `Documents` | Presentation | Page component | Uploads, lists, filters, and deletes PDFs |
| `api.js` | Presentation | API client | Centralizes Axios calls, upload progress, and error normalization |
| `main.py` | Infrastructure | FastAPI application | Creates the ASGI app, startup lifecycle, middleware, and mounted routers |
| `documents.py` | Business Logic | Route module | Validates uploads, persists document metadata, and indexes chunks |
| `summaries.py` | Business Logic | Route module | Retrieves document content and requests summary generation |
| `chat.py` | Business Logic | Route module | Embeds questions, retrieves context, and stores chat turns |
| `quizzes.py` | Business Logic | Route module | Generates quizzes and persists evaluated results |
| `puzzles.py` | Business Logic | Route module | Generates flashcards and other study puzzles |
| `progress.py` | Business Logic | Route module | Aggregates learning statistics from SQLite |
| `document_processor.py` | Business Logic | Processing service | Extracts supported document text and creates chunks |
| `pdf_processor.py` | Business Logic | Processing service | Provides dedicated PDF extraction and chunking utilities |
| `embeddings.py` | Business Logic | ML service | Lazily loads Sentence Transformers and creates vectors |
| `retriever.py` | Business Logic | Retrieval service | Manages ChromaDB indexing, filtering, search, and deletion |
| `gemini_service.py` | Business Logic | AI integration service | Builds prompts, calls Gemini models, parses output, and handles fallbacks |
| `database.py` | Data Access | Session factory | Creates the SQLAlchemy engine and request-scoped sessions |
| `db_models.py` | Data Access | ORM model definitions | Defines documents, chats, quizzes, and activity tables |
| `ChromaRetriever` collection | Data Access | Vector store | Stores chunk text, embeddings, document IDs, and page metadata |
| Upload directory | Data Access | File store | Holds uploaded source files addressed by generated document IDs |
| `config.py` | Infrastructure | Configuration | Loads environment variables and resolves runtime paths |
| CORS middleware | Infrastructure | Middleware | Controls browser origins and cross-origin API access |
| SQLite database | Infrastructure | Relational store | Persists durable application and learning state |
| Google Gemini API | Infrastructure | External AI service | Generates summaries, answers, quizzes, and puzzles |
