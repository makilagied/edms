# EDMS - Document Management System

A full-stack document management system with OCR capabilities, built with FastAPI (backend) and Next.js (frontend).

## Project Structure

```
edms/
├── backend/          # FastAPI backend
│   ├── app/         # Main application code
│   ├── run.py       # Server startup script
│   ├── requirements.txt
│   └── ...
├── frontend/        # Next.js frontend
│   ├── app/         # Next.js app directory
│   ├── components/  # React components
│   ├── lib/         # Utilities and API client
│   └── ...
└── README.md
```

## Quick Start

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Configure environment (optional):
```bash
cp config.template .env
# Edit .env with your settings
```

4. Run the server:
```bash
python run.py
```

The backend will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment (optional):
Create `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

4. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Features

- Document upload and management
- Full-text search with OCR support
- Support for multiple file types (PDF, DOCX, XLSX, PPTX, images, etc.)
- OCR text extraction using Tesseract
- Metadata extraction
- Document preview and download
- Tag-based organization

## Documentation

- Backend: See `backend/README.md`
- Frontend: See `frontend/README.md`
- OCR Setup: See `backend/INSTALLATION_OCR.md`

## Requirements

- Python 3.8+
- Node.js 18+
- Tesseract OCR (for OCR features)
- MinIO (for object storage)
