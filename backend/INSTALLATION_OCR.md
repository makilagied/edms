# Enhanced Document Processing Installation Guide

This guide covers installing the enhanced document processing features including OCR, advanced text extraction, and improved metadata extraction.

## Prerequisites

### 1. Install Tesseract OCR

**Windows:**
1. Download Tesseract installer from: https://github.com/UB-Mannheim/tesseract/wiki
2. Install it (default location: `C:\Program Files\Tesseract-OCR`)
3. Add to PATH or set environment variable:
   ```
   setx TESSDATA_PREFIX "C:\Program Files\Tesseract-OCR\tessdata"
   ```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get update
sudo apt-get install tesseract-ocr
sudo apt-get install libtesseract-dev
```

**macOS:**
```bash
brew install tesseract
```

### 2. Install Poppler (for PDF to image conversion)

**Windows:**
1. Download from: https://github.com/oschwartz10612/poppler-windows/releases/
2. Extract and add `bin` folder to PATH

**Linux:**
```bash
sudo apt-get install poppler-utils
```

**macOS:**
```bash
brew install poppler
```

## Python Dependencies

Install the enhanced requirements:

```bash
pip install -r requirements.txt
```

New dependencies include:
- `pytesseract>=0.3.10` - OCR for images
- `pdf2image>=1.16.3` - Convert PDF pages to images for OCR
- `python-docx>=1.1.0` - Word document text extraction
- `python-pptx>=0.6.23` - PowerPoint text extraction
- `exifread>=3.0.0` - Image metadata extraction

## Database Migration

After installation, run the database migration to add new fields:

```bash
python app/migrations/add_enhanced_fields.py
```

Or manually run the migration function:

```python
from app.migrations.add_enhanced_fields import migrate_database
migrate_database("edms.db")
```

## Features Enabled

After installation, the system will:

1. **OCR for Images**: Automatically extract text from images (JPG, PNG, TIFF, etc.)
2. **Enhanced PDF Processing**: Extract text and metadata from PDFs
3. **Word Documents**: Extract text from .docx files
4. **Excel Spreadsheets**: Extract data from .xlsx files
5. **PowerPoint**: Extract text from .pptx presentations
6. **Metadata Extraction**: Extract EXIF data from images, PDF metadata, etc.
7. **Full-Text Search**: Improved search using extracted text and metadata
8. **Searchable Text Index**: Combined searchable field for faster searches

## Configuration

### Enable/Disable OCR

In `app/main.py`, you can configure OCR usage:

```python
use_ocr_for_images = True   # Enable OCR for images
use_ocr_for_pdfs = False    # Enable OCR for scanned PDFs (slower but more accurate)
```

### Tesseract Configuration

If Tesseract is not in your PATH, you can specify the path in `app/document_processor.py`:

```python
import pytesseract
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
```

## Testing

Test the installation:

1. Upload an image - OCR should extract text
2. Upload a PDF - Text should be extracted
3. Upload a Word document - Text should be extracted
4. Check the database - `extracted_text` and `searchable_text` fields should be populated
5. Search for text - Should find documents by their content

## Troubleshooting

### Tesseract not found
- Ensure Tesseract is installed and in PATH
- Set `pytesseract.pytesseract.tesseract_cmd` to the full path

### PDF to image conversion fails
- Ensure Poppler is installed and in PATH
- On Windows, ensure `pdftoppm.exe` is accessible

### OCR is slow
- This is normal for large images or scanned documents
- Consider processing asynchronously for production use

### Import errors
- Ensure all dependencies are installed: `pip install -r requirements.txt`
- Check Python version compatibility (Python 3.8+)

## Performance Notes

- OCR processing can be slow for large images
- PDF text extraction is fast for text-based PDFs
- Scanned PDFs with OCR are slower but more accurate
- Consider processing documents asynchronously in production

