# EDMS Backend

FastAPI backend for the Document Management System.

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Configure environment variables (optional):
```bash
cp config.template .env
# Edit .env with your settings
```

3. Run the server:
```bash
python run.py
```

## Project Structure

- `app/` - Main application code
  - `main.py` - FastAPI application and routes
  - `models.py` - Database models
  - `schemas.py` - Pydantic schemas
  - `crud.py` - Database operations
  - `document_processor.py` - Document processing and OCR
  - `minio_client.py` - MinIO storage client
  - `database.py` - Database connection
  - `config.py` - Configuration settings
  - `migrations/` - Database migration scripts
  - `utils/` - Utility scripts

## Running

The server will start on `http://0.0.0.0:8000` by default.

API documentation available at: `http://localhost:8000/docs`

