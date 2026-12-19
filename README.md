
# InfoDigest: AI-Powered Summarizer
InfoDigest is an intelligent web application designed to combat information overload by automatically generating concise and coherent summaries from scientific and research documents. It leverages advanced Natural Language Processing (NLP) techniques, combining both extractive and abstractive summarization methods.

The platform supports multiple document formats (.docx, .txt, .pdf) and includes essential text analysis features like word count and keyword extraction, making academic information more accessible and digestible for researchers and a wide range of users.

## Features
Intelligent Summarization: Generates summaries using state-of-the-art extractive and abstractive models.

* Extractive: Selects the most important sentences from the original text.

* Abstractive: Generates new sentences to form a concise summary (like a human).

* Multi-Format Support: Easily upload and process files in .docx, .txt, and .pdf formats.

* Text Analysis: Provides supplementary metrics, including Word Count and Keyword Extraction.

* Robust User System: Features a MERN-based user-friendly interface with user authentication.

* Standard Users: Access summary history and provide feedback on results.

* Administrators: Manage user accounts and view overall system analytics.

## Performance Overview
The system's performance was evaluated using ROGUE (Recall-Oriented Understudy for Gisting Evaluation) metrics, comparing InfoDigest against various baselines and prior works.

**Abstractive Summarization Results**
| Metric | InfoDigest (LongT5) | Baselines |
| :--- | :---: | :---: |
| **ROGUE-1** | 0.4118 | 0.41–0.44 |
| **ROGUE-2** | 0.1619 | 0.15–0.18 |
| **ROGUE-L** | 0.2431 | 0.24–0.26 |

Interpretation: InfoDigest's Abstractive Summarization model (utilizing LongT5) achieves competitive performance, falling within the range of established baselines across all major ROGUE metrics.

**Extractive Summarization Results**
| Metric | InfoDigest | Prior Works (TextRank) | Lead-3 Baseline |
| :--- | :---: | :---: | :---: |
| **ROGUE-1** | 0.2803 | $\approx 0.30–0.33$ | $\approx 0.40–0.43$ |
| **ROGUE-2** | 0.0903 | $\approx 0.11–0.13$ | $\approx 0.17–0.20$ |
| **ROGUE-L** | 0.1876 | $\approx 0.25–0.28$ | $\approx 0.36$ |

Interpretation: For Extractive Summarization, InfoDigest provides a functional baseline using traditional NLP techniques (TF-IDF, cosine similarity, KNN, PageRank) but performs lower than the sophisticated TextRank and the simple Lead-3 baselines, indicating areas for future model improvement.

## Technology Stack
InfoDigest is built on a modern, robust, and scalable stack, integrating MERN with Python for AI models.

Core Technologies (MERN + Python)
| Category | Tool/Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | **React** | User Interface and experience. |
| **Backend (Web)** | **Express.js** | Handling user authentication, API routing, and system logic. |
| **Backend (AI/ML)** | **FastAPI (Python)** | High-performance API for serving the intelligent summarization models. |
| **Database** | **MongoDB** | NoSQL database for flexible data storage (user data, summary history). |
| **AI Models** | **Python (Jupyter Notebook)** | Used for model creation, training, and deployment. |

## Algorithms
| Summarization Type | Algorithms Used |
| :--- | :--- |
| **Extractive** | TF-IDF, Cosine Similarity, K-Nearest Neighbors (KNN), PageRank |
| **Abstractive** | LongT5 (Transformer Model) |

## Development Tools & Environment
* Platform: Windows
* IDE: VS Code
* API Testing: Postman
* Environment Management: Anaconda
* GPU: NVIDIA GeForce RTX 3060 (Used for model training)
* Diagraming Tool: Draw io

## Architecture
InfoDigest is a **MERN** application (MongoDB · Express · React · Node.js) with a separate **FastAPI** microservice that hosts the NLP models. Detailed diagrams (folder graph, sequences, data model) are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```mermaid
flowchart LR
  U((User)) --> FE["React SPA (Vite)<br/>:5173"]
  FE -- "REST + JWT<br/>/api/v1" --> BE["Express API (Node.js)<br/>:5000"]
  BE -- Mongoose --> DB[("MongoDB<br/>users · summaries")]
  BE -- "HTTP (server-to-server)" --> ML["FastAPI ML service<br/>:8000"]
  ML --> EXT["Extractive<br/>TF-IDF · KNN graph · PageRank"]
  ML --> ABS["Abstractive<br/>LongT5"]
  BE --> FS[["uploads/ (source files)"]]
```

| Layer | Responsibility | Talks to |
| :--- | :--- | :--- |
| **React frontend** | UI, routing, route guards, session (JWT) storage | Express only, via `src/api/client.js` |
| **Express backend** | Auth (bcrypt + JWT), authorization, users, summary history, analytics, file uploads | MongoDB, ML service |
| **FastAPI ML service** | Text extraction from `.txt/.pdf/.docx`, extractive + abstractive summarization, keywords, counts | Nothing (stateless) |
| **MongoDB** | `users` and `summaries` collections (database `omni_digest`) | — |

**Design principles**
* **Single entry point:** the browser only ever calls Express. The ML service is internal and stateless, so it can be scaled or swapped independently.
* **Layered backend:** `routes → middleware → controllers → services → models`. Controllers stay thin; business rules live in services; errors are thrown as `ApiError` and turned into JSON by one error handler.
* **Server-side authorization:** every protected route verifies the JWT and re-reads the user from MongoDB, so revoking admin access takes effect immediately. Frontend guards only improve UX.
* **Graceful degradation:** if the LongT5 weights are missing, the ML service still starts. Extractive summaries keep working and abstractive requests return `503`.

### How a summary is produced
1. The user pastes text or uploads a file in the React app (`components/TextSummarizer.jsx`).
2. React calls `POST /api/v1/summarize/text` or `/summarize/file` on Express (public, so guests can try it).
3. Express validates the input. For files, multer stores the upload temporarily, then Express forwards it to FastAPI and deletes the temp file.
4. FastAPI extracts the text, runs the extractive pipeline (always, for keywords) and, if requested, LongT5. It returns the summary, keywords and word/sentence counts.
5. If the user is logged in, React saves the result with `POST /summaries` (and the source file with `POST /summaries/:id/file`). The user can then rate it with `PATCH /summaries/:id/feedback`.

### Authentication & roles
* `POST /auth/login` accepts a username **or** email and returns `{ token, user }`. Tokens are HS256 JWTs (`JWT_EXPIRES_IN`, default 7 days) carrying only the user id.
* The frontend keeps the session in `localStorage` ("remember me") or `sessionStorage` and sends `Authorization: Bearer <token>`. A `401` clears the session.
* Roles: **guest** (summarize only), **user** (history, feedback, own profile), **admin** (`adminAccess: true`: manage users, analytics, view any profile).
* There is no admin sign-up. Promote the first admin directly in MongoDB:
  `db.users.updateOne({ userName: "<name>" }, { $set: { adminAccess: true } })`

### Data model
* **User:** `fullName, userName, gender, dob, email, password (bcrypt), profilePicture, adminAccess, timestamps`
* **Summary:** `user_id → User, originalContent{text, wordCount, sentenceCount}, summarizedContent{…}, keywords[], feedback (1–5), summaryLength (0 Very Short · 1 Short · 2 Medium · 3 Long), summaryType (extractive | abstractive), inputMedium{type, file{filePath, name, type, size}}, timestamps`

## Project Structure
```
info_digest/
├── backend/                 # Express API (Node.js): auth, users, summaries, analytics
│   └── src/
│       ├── config/          # env + MongoDB connection
│       ├── models/          # Mongoose schemas (User, Summary)
│       ├── routes/          # /api/v1 route definitions
│       ├── controllers/     # request → service → response
│       ├── services/        # business logic, ML service client
│       ├── middleware/      # JWT auth, uploads, validation, errors
│       └── utils/
├── frontend/                # React (Vite) client
│   └── src/
│       ├── api/             # axios client + one module per resource
│       ├── components/      # shared UI, route guards
│       ├── hooks/           # useSession
│       ├── pages/           # routed pages (admin/ for the admin panel)
│       ├── styles/          # CSS
│       └── utils/           # session storage helpers
├── ml-service/              # FastAPI summarization microservice
│   ├── app/
│   │   ├── api/v1/          # /api/v1/summarize/*, /api/v1/health
│   │   ├── core/            # settings, exceptions
│   │   ├── schemas/         # Pydantic models
│   │   ├── services/        # extractive, abstractive (LongT5), document parsing
│   │   └── utils/
│   ├── models/              # put longt5_best_model/ here (gitignored)
│   └── research/            # training notebooks and logs
└── docs/
```

## Getting Started

**Prerequisites:** Node.js 18+, Python 3.10+, MongoDB 6+ (local or Atlas).

1. **Create the environment files** (see [Environment Configuration](#environment-configuration)):
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   cp ml-service/.env.example ml-service/.env
   # then set a strong JWT secret in backend/.env:
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
2. **ML service** (port 8000):
   ```bash
   cd ml-service
   python -m venv .venv && source .venv/bin/activate   # or: conda activate <env>
   pip install -r requirements.txt
   python -c "import nltk; [nltk.download(p) for p in ['punkt','punkt_tab','stopwords','wordnet','averaged_perceptron_tagger','averaged_perceptron_tagger_eng']]"
   uvicorn app.main:app --reload --port 8000
   ```
   Put the fine-tuned model in `ml-service/models/longt5_best_model/` (or set `MODEL_PATH`). Interactive API docs: http://localhost:8000/docs
3. **Backend** (port 5000):
   ```bash
   cd backend && npm install && npm run dev
   ```
4. **Frontend** (port 5173):
   ```bash
   cd frontend && npm install && npm run dev
   ```
5. **Check the wiring:** open http://localhost:5000/api/v1/health. You should see `"database": "connected"` and `"mlService": "reachable"`.

Start order: MongoDB → ML service → backend → frontend. The backend refuses to start without MongoDB, and reports `"mlService": "unreachable"` until FastAPI is up.

### Run with Docker (development)
**Prerequisites:** Docker with Compose v2. You don't need Node, Python, MongoDB or NLTK on the host.

```bash
cp .env.example .env          # optional: set JWT_SECRET / host ports
docker compose up --build
```

| Service | URL |
| :--- | :--- |
| Frontend (Vite) | http://localhost:5173 |
| API health | http://localhost:5000/api/v1/health |
| ML docs | http://localhost:8000/docs |
| MongoDB | `mongodb://localhost:27017/omni_digest` (Compass) |

- **Hot reload:** each service's source is bind-mounted. Vite HMR, nodemon and `uvicorn --reload` pick up edits.
- **Model weights:** put LongT5 in `ml-service/models/longt5_best_model/` on the host, then restart `ml-service`. Without it, abstractive returns 503.
- **Env:** compose sets the connection settings (`MONGO_URI`, `ML_SERVICE_URL`, …), and they take precedence over the per-service `.env` files.
- **Data:** MongoDB lives in the `mongo-data` volume. Uploaded files go to `backend/uploads/` on the host. `docker compose down -v` wipes the database.
- **First admin:** `docker compose exec mongo mongosh omni_digest --eval 'db.users.updateOne({userName:"<name>"},{$set:{adminAccess:true}})'`
- **Dependency changes:** after editing `package.json` or `requirements.txt`, run `docker compose up -d --build --renew-anon-volumes`. `node_modules` lives in an anonymous volume, so a plain rebuild keeps the old one.
- **Edits not detected?** Add `CHOKIDAR_USEPOLLING=true` (Node services) or `WATCHFILES_FORCE_POLLING=true` (ml-service) to that service's `environment`.

## Environment Configuration
Each service reads its own `.env` file. **Only the `.env.example` files are committed**; real `.env` files are gitignored. When you add a new variable, add it to the matching `.env.example` with a safe placeholder.

### `backend/.env`
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `MONGO_URI` | ✅ | — | MongoDB connection string, e.g. `mongodb://localhost:27017/omni_digest` |
| `JWT_SECRET` | ✅ | — | Long random string used to sign tokens. Changing it logs everyone out. |
| `JWT_EXPIRES_IN` | | `7d` | Token lifetime (`1h`, `7d`, …) |
| `PORT` | | `5000` | API port |
| `ML_SERVICE_URL` | | `http://localhost:8000/api/v1` | Base URL of the FastAPI service, **including** `/api/v1` |
| `ML_TIMEOUT_MS` | | `120000` | Max wait for a summary (abstractive on CPU is slow) |
| `CORS_ORIGIN` | | `http://localhost:5173` | Comma-separated list of allowed frontend origins (must match the browser URL exactly) |
| `UPLOAD_DIR` | | `uploads` | Where uploaded files are stored, relative to `backend/` |

### `frontend/.env`
| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000/api/v1` | Express API base URL. Baked in at build time, so rebuild after changing it. |

> Everything prefixed `VITE_` ends up in the browser bundle. Never put secrets in `frontend/.env`.

### `ml-service/.env`
| Variable | Default | Description |
| :--- | :--- | :--- |
| `MODEL_PATH` | `./models/longt5_best_model` | Directory of the fine-tuned LongT5 model |
| `DEVICE` | `cpu` | `cpu`, `cuda` or `mps` |
| `MAX_INPUT_TOKENS` | `4096` | Input truncation length for LongT5 |
| `CORS_ORIGINS` | `http://localhost:5000,http://localhost:5173` | Only relevant if a browser calls the service directly |
| `HOST` / `PORT` | `0.0.0.0` / `8000` | Used by `python -m app.main` |

### Recommendations
* **One `.env` per service, never a shared root `.env`.** Each service only sees the values it needs, and the frontend can never accidentally bundle a backend secret.
* **Per environment:** keep `.env` for local development. In staging and production, inject variables through the host (Docker/Compose `env_file`, Render/Railway/Vercel settings, Kubernetes secrets) instead of copying files to servers.
* **Secrets:** generate a unique `JWT_SECRET` per environment (48+ random bytes). Use a MongoDB user with a password in `MONGO_URI` outside local dev, and rotate anything that has been committed or shared.
* **Production values:** set `CORS_ORIGIN` to the real frontend domain, `VITE_API_URL` to the public API URL, and keep `ML_SERVICE_URL` on a private network address. Don't expose port 8000 publicly.
* **Fail fast:** the backend refuses to start if `MONGO_URI` or `JWT_SECRET` is missing (`backend/src/config/env.js`). Add new required variables to that list.

## API Overview (Express, `/api/v1`)
| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| POST | `/auth/register` | public | Create an account |
| POST | `/auth/login` | public | Log in with username or email → `{ token, user }` |
| GET | `/auth/me` | user | Current user |
| GET | `/users` | admin | List users |
| GET | `/users/:id` | self / admin | User profile |
| GET | `/users/:id/summaries` | self / admin | A user's summary history |
| PATCH | `/users/:id/admin-access` | admin | Grant or revoke admin access |
| POST | `/summarize/text` | public | Summarize raw text |
| POST | `/summarize/file` | public | Summarize a `.txt` / `.pdf` / `.docx` file (field `summaryFile`) |
| POST | `/summaries` | user | Save a summary to history |
| POST | `/summaries/:id/file` | owner | Attach the source file |
| PATCH | `/summaries/:id/feedback` | owner | Rate a summary (1–5) |
| GET | `/analytics` | admin | Aggregated usage statistics |

Authenticated requests send `Authorization: Bearer <token>`.

## Health Checks & Troubleshooting
| Check | Expected |
| :--- | :--- |
| `GET http://localhost:8000/api/v1/health` | `{"status":"ok","abstractive_model_loaded":true\|false}` |
| `GET http://localhost:5000/api/v1/health` | `200` with `database: connected`, `mlService: reachable` (`503` = degraded) |

| Symptom | Likely cause |
| :--- | :--- |
| Backend exits with `Missing required environment variables` | `backend/.env` missing or incomplete |
| Browser console shows a CORS error | Frontend URL isn't in `CORS_ORIGIN` (e.g. `127.0.0.1` vs `localhost`) |
| `502 Failed to communicate with Python summarizer service` | ML service not running, or wrong `ML_SERVICE_URL` (must end in `/api/v1`) |
| `503 Abstractive model is not loaded` | LongT5 weights not found at `MODEL_PATH` |
| `504` on abstractive summaries | Generation is slower than `ML_TIMEOUT_MS`; raise it or use a GPU (`DEVICE=cuda`) |
| NLTK `LookupError` in ML logs | NLTK data not downloaded (see step 2 of Getting Started) |
| Suddenly logged out | Token expired or `JWT_SECRET` changed |

## Datasets & Models
| Component | Dataset | Purpose |
| :--- | :--- | :--- |
| **Training Dataset** | `ccdv/arxiv-summarization` | Used to train the abstractive and extractive models. |
| **Testing Dataset** | `cnn_dailymail` | Used for evaluating the final model performance. |

## Project Objectives
* To develop an AI-powered text summarization solution using Python for intelligent model creation and deploying a MERN-based web interface for users to access and condense textual content and file input into concise summaries.
* To utilize Natural Language Processing (NLP) methodologies for extractive and abstractive summarization to enable InfoDigest to intelligently process and condense text.

## References
* T. Cao, H. Lee and Y. Choi, "Hybrid Extractive-Abstractive Summarization with Retrieval-Augmented Generation," 2023.
* A. Vaswani, N. Shazeer, N. Parmar, J. Uszkoreit, L. Jones, A. N. Gomez, Ł. Kaiser and I. Polosukhin, "Attention Is All You Need," in Advances in Neural Information Processing Systems (NeurIPS), 2017.
* L. Fred, "Automatic Text Summarization with Machine Learning: An Overview," 2021.
* B. Sharma, A. Choudhary, M. Ahmad and S. Kharel, "Evaluation of Extractive and Abstractive Approaches for Text Summarization," Engineering Proceedings, vol. 59, no. 1, p. 194, 2023.
* M. Anwar, R. Raj and K. Yadav, "Text Summarization using Deep Learning: A Study on Automatic Summarization," 2024.
* A. Nenkova and K. McKeown, "Abstractive summarization: An overview of the state of the art," Foundations and Trends in Information Retrieval, vol. 14, no. 5, p. 335–422, 2019.
* O. Article, "Anwar, M.; Raj, R.; Yadav, K.," Abstractive Text Summarization: State of the Art, Challenges, and Improvements, 2024.
* W.-T. Hsu, C.-K. Lin, M.-Y. Lee, K. Min, J. Tang and M. Sun, "A Unified Model for Extractive and Abstractive Summarization using Inconsistency Loss," in Proc. of the 56th Annual Meeting of the Association for Computational Linguistics (ACL), Melbourne, Australia, 2018.
* S. Subramanian, R. Nallapati and B. Xiang, "On Extractive and Abstractive Neural Document Summarization with Transformer Language Models," in Proc. of the 2019 Conference on Empirical Methods in Natural Language Processing and the 9th International Joint Conference on Natural Language Processing (EMNLP-IJCNLP), Hong Kong, China, 2019.
* S. Shinde, S. Nema and S. Raut, "Extractive-Abstractive Approach for Multi-document Summarization," in Extractive-Abstractive Approach for Multi-document Summarization, Dublin, Ireland, 2022.
