# Dev notes

Run instructions now live in the README ("Getting Started"). Quick reference:

```
ml-service:  cd ml-service && uvicorn app.main:app --reload --port 8000   # docs: http://localhost:8000/docs
backend:     cd backend && npm run dev                                     # http://localhost:5000/api/v1
frontend:    cd frontend && npm run dev                                    # http://localhost:5173
```

IMPLEMENT:
  Highlight original text?
  
  EXTRA FEATURES:
  OCR
  
  OPTIONAL:
  summary length: numeric -> string
  modify user roles: user, admin, superAdmin
