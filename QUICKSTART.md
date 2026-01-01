# Quick Start Guide

## For Windows Users (You're on Windows!)

### Step 1: Create Environment File
```powershell
Copy-Item config.template .env
```

### Step 2: Install Dependencies
```powershell
pip install -r requirements-windows.txt
```

**If you encounter build errors (especially with Pillow on Python 3.13):**
```powershell
# Try the flexible version file instead
pip install -r requirements-windows-flexible.txt
```

**Or install Pillow separately first:**
```powershell
pip install pillow
pip install -r requirements-windows.txt
```

### Step 3: Ensure MinIO is Running
If you already have MinIO running via Docker, you're good! Otherwise:
```powershell
docker run -d -p 9000:9000 -p 9001:9001 --name minio -e "MINIO_ROOT_USER=minioadmin" -e "MINIO_ROOT_PASSWORD=minioadmin" minio/minio server /data --console-address ":9001"
```

### Step 4: Update .env File (if needed)
Edit `.env` and update MinIO endpoint if your MinIO is not on `localhost:9000`:
```
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
```

### Step 5: Run the Application
```powershell
python run.py
```

### Step 6: Access the Application
- **Web Interface**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **MinIO Console**: http://localhost:9001 (login: minioadmin/minioadmin)

## What You Can Do

1. **Upload Documents**: Drag and drop files or click to browse
2. **Search**: Use the search bar to find documents by name, description, or content
3. **Download**: Click the download button on any document
4. **Preview**: Get a temporary preview link for documents
5. **Manage**: Add descriptions and tags to organize your documents

## Next Steps for AI Integration

The system is ready for AI integration! You can:

1. **Add OCR**: Integrate Tesseract or cloud OCR services in `app/document_processor.py`
2. **Add AI Processing**: Use OpenAI, Azure AI, or other services to process documents
3. **Semantic Search**: Add embeddings for better search capabilities
4. **Auto-Classification**: Use AI to automatically tag and categorize documents

Check the `app/document_processor.py` file for the `extract_text_from_image` method - it's a placeholder ready for OCR integration!

