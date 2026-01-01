# Project Structure

This document describes the reorganized project structure with separate `backend/` and `frontend/` folders.

## Directory Layout

```
edms/
├── backend/                    # FastAPI Backend
│   ├── app/                   # Python application package
│   │   ├── __init__.py
│   │   ├── main.py           # FastAPI app and routes
│   │   ├── models.py         # SQLAlchemy models
│   │   ├── schemas.py        # Pydantic schemas
│   │   ├── crud.py           # Database operations
│   │   ├── database.py       # Database connection
│   │   ├── config.py         # Configuration settings
│   │   ├── document_processor.py  # Document processing & OCR
│   │   ├── minio_client.py   # MinIO storage client
│   │   ├── migrations/       # Database migrations
│   │   └── utils/            # Utility scripts
│   ├── run.py                # Server startup script
│   ├── requirements.txt      # Python dependencies
│   ├── Dockerfile            # Docker configuration
│   ├── docker-compose.yml    # Docker Compose configuration
│   ├── edms.db              # SQLite database (generated)
│   ├── temp/                # Temporary files directory
│   └── README.md            # Backend documentation
│
├── frontend/                  # Next.js Frontend
│   ├── app/                  # Next.js app directory
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Dashboard page
│   │   ├── documents/       # Documents list page
│   │   ├── upload/          # Upload page
│   │   ├── search/          # Search page
│   │   └── settings/        # Settings page
│   ├── components/           # React components
│   │   └── Navigation.tsx   # Navigation menu
│   ├── lib/                 # Utilities and API client
│   │   ├── api.ts           # Axios API client
│   │   └── utils.ts         # Utility functions
│   ├── styles/              # Global styles
│   │   └── globals.css
│   ├── types/               # TypeScript definitions
│   │   └── index.ts
│   ├── package.json         # Node.js dependencies
│   ├── next.config.js       # Next.js configuration
│   ├── tsconfig.json        # TypeScript configuration
│   └── README.md            # Frontend documentation
│
├── README.md                 # Main project README
├── PROJECT_STRUCTURE.md      # This file
└── .gitignore               # Git ignore rules
```

## Running the Application

### Backend

```bash
cd backend
pip install -r requirements.txt
python run.py
```

Backend runs on: `http://localhost:8000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:3000`

## Key Changes

1. **Backend** - All Python/FastAPI code is now in `backend/`
2. **Frontend** - All Next.js/React code is in `frontend/`
3. **Database** - SQLite database moved to `backend/edms.db`
4. **Temporary files** - Moved to `backend/temp/`
5. **Old static files** - Removed from backend (replaced by Next.js frontend)

## Import Paths

### Backend
All imports remain `from app.xxx` - they work because `run.py` adds the backend directory to Python path.

### Frontend
API client uses `NEXT_PUBLIC_API_URL` environment variable (defaults to `http://localhost:8000`).

