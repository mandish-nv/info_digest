# InfoDigest Architecture

InfoDigest is a **MERN** app (MongoDB · Express · React · Node.js) with a **FastAPI** microservice for the NLP models.
The browser talks only to Express; Express owns auth and data and calls the ML service server-to-server.

## 1. Folder structure

```mermaid
graph LR
  root["info_digest/"]

  root --> FE["frontend/<br/>React + Vite"]
  root --> BE["backend/<br/>Express API"]
  root --> ML["ml-service/<br/>FastAPI"]
  root --> DOCS["docs/"]

  FE --> FEsrc["src/"]
  FEsrc --> FEapi["api/<br/>client.js · auth · users · summaries · summarize · analytics"]
  FEsrc --> FEcomp["components/<br/>StatusBar · TextSummarizer · SummaryCard · Footer<br/>ProtectedRoute · GuestRoute"]
  FEsrc --> FEpages["pages/<br/>Landing · Login · Register · RegisterStatus · UserProfile · Error"]
  FEpages --> FEadmin["admin/<br/>AdminPanel · ManageUsers · ViewAnalytics · ManageAiModels"]
  FEsrc --> FEhooks["hooks/useSession.js"]
  FEsrc --> FEutils["utils/session.js"]
  FEsrc --> FEstyles["styles/*.css"]
  FEsrc --> FErouter["router.jsx · main.jsx"]

  BE --> BEsrc["src/"]
  BEsrc --> BEcfg["config/<br/>env.js · db.js"]
  BEsrc --> BEroutes["routes/<br/>auth · users · summaries · summarize · analytics"]
  BEsrc --> BEctrl["controllers/"]
  BEsrc --> BEsvc["services/<br/>auth · user · summary · analytics · mlClient"]
  BEsrc --> BEmw["middleware/<br/>auth · upload · validateObjectId · errorHandler"]
  BEsrc --> BEmodels["models/<br/>user.model · summary.model"]
  BEsrc --> BEutils["utils/ApiError.js"]
  BE --> BEup["uploads/ (gitignored)<br/>temp/ · files/"]

  ML --> MLapp["app/"]
  MLapp --> MLapi["api/v1/endpoints/summarize.py"]
  MLapp --> MLcore["core/<br/>config.py · exceptions.py"]
  MLapp --> MLschemas["schemas/summarize.py"]
  MLapp --> MLsvc["services/<br/>summarizer · extractive · abstractive · document_parser"]
  MLapp --> MLutils["utils/text.py"]
  ML --> MLmodels["models/longt5_best_model (gitignored)"]
  ML --> MLresearch["research/<br/>notebooks · training logs"]
```

### Request layering

```mermaid
graph TD
  subgraph Express backend
    R[routes] --> M[middleware: auth / upload / validate] --> C[controllers] --> S[services] --> DB[(Mongoose models)]
    S --> MLC[mlClient]
  end
  subgraph FastAPI ml-service
    E[api/v1 endpoints] --> SUM[services/summarizer]
    SUM --> EXT[extractive: TF-IDF + KNN graph + PageRank]
    SUM --> ABS[abstractive: LongT5]
    E --> DP[document_parser: txt / docx / pdf]
  end
  MLC -- HTTP --> E
```

## 2. System and request flow

```mermaid
flowchart LR
  U((User)) --> FE["React SPA<br/>:5173"]
  FE -- "axios + Bearer JWT<br/>VITE_API_URL" --> BE["Express API<br/>:5000 /api/v1"]
  BE -- Mongoose --> DB[("MongoDB<br/>omni_digest")]
  BE -- "JSON / multipart<br/>ML_SERVICE_URL" --> ML["FastAPI ML service<br/>:8000 /api/v1"]
  ML --> EXT[Extractive summarizer]
  ML --> ABS["LongT5 model<br/>(optional, 503 if missing)"]
  BE -- "multer" --> FS[["backend/uploads/"]]
```

### Summarize and save (logged-in user)

```mermaid
sequenceDiagram
  participant FE as React
  participant BE as Express
  participant ML as FastAPI
  participant DB as MongoDB

  FE->>BE: POST /summarize/text (or /summarize/file)
  BE->>ML: POST /api/v1/summarize/text|file
  ML-->>BE: summary, keywords, counts
  BE-->>FE: same payload
  FE->>BE: POST /summaries (JWT)
  BE->>DB: insert Summary {user_id from token}
  BE-->>FE: 201 {summary}
  opt file input
    FE->>BE: POST /summaries/:id/file
    BE->>DB: set inputMedium.file
  end
  FE->>BE: PATCH /summaries/:id/feedback {rating}
```

## 3. Authentication

```mermaid
sequenceDiagram
  participant FE as React
  participant BE as Express
  participant DB as MongoDB

  FE->>BE: POST /auth/login {userName|email, password}
  BE->>DB: find user, bcrypt.compare
  BE-->>FE: {token (JWT, sub=userId), user}
  FE->>FE: saveSession() → localStorage/sessionStorage
  FE->>BE: any request + Authorization: Bearer token
  BE->>BE: requireAuth → verify JWT, load req.user
  alt admin route
    BE->>BE: requireAdmin (user.adminAccess)
  else self-or-admin route
    BE->>BE: requireSelfOrAdmin(:id)
  end
  BE-->>FE: 200 / 401 (session cleared) / 403
```

Frontend guards: `GuestRoute` (`/login`, `/register`), `ProtectedRoute` (`/profile`, `/profile/:id`), `ProtectedRoute adminOnly` (`/adminPanel`). The server still enforces every rule.

## 4. Data model

```mermaid
erDiagram
  USER ||--o{ SUMMARY : owns
  USER {
    ObjectId _id
    string fullName
    string userName
    string gender
    date dob
    string email
    string password "bcrypt hash"
    string profilePicture "data URL"
    bool adminAccess
    date createdAt
  }
  SUMMARY {
    ObjectId _id
    ObjectId user_id FK
    object originalContent "text, wordCount, sentenceCount"
    object summarizedContent "text, wordCount, sentenceCount"
    array keywords
    number feedback "1-5"
    number summaryLength "0 VeryShort, 1 Short, 2 Medium, 3 Long"
    string summaryType "extractive | abstractive"
    object inputMedium "type text|file, file{filePath,name,type,size}"
    date createdAt
  }
```
