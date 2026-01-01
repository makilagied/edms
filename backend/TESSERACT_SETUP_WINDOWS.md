# Tesseract OCR Setup for Windows

The error you're seeing indicates that Tesseract OCR is installed but Python can't find the executable.

## Quick Fix

You have two options:

### Option 1: Set Environment Variable (Recommended)

1. **Find your Tesseract installation path** - Usually:
   - `C:\Program Files\Tesseract-OCR\tesseract.exe`
   - `C:\Program Files (x86)\Tesseract-OCR\tesseract.exe`

2. **Add to System PATH**:
   - Open System Properties → Environment Variables
   - Under "System variables", find "Path" and click Edit
   - Click "New" and add: `C:\Program Files\Tesseract-OCR`
   - Click OK on all windows
   - **Restart your terminal/IDE** for changes to take effect

3. **Verify installation**:
   ```powershell
   tesseract --version
   ```

### Option 2: Configure in .env file (If PATH doesn't work)

1. Create or edit `.env` file in the project root
2. Add these lines:
   ```env
   TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
   TESSDATA_PREFIX=C:\Program Files\Tesseract-OCR\tessdata
   ```
3. Restart the backend server

### Option 3: Hardcode in code (Quick but not recommended)

Edit `app/document_processor.py` and uncomment/modify this line:

```python
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
```

Replace the path with your actual Tesseract installation path.

## Verify Installation

After setting up, restart your backend server and try uploading a PDF again. Check the logs - you should see:
```
INFO:app.document_processor:Found Tesseract at: C:\Program Files\Tesseract-OCR\tesseract.exe
```

Instead of:
```
ERROR: tesseract is not installed or it's not in your PATH
```

## Download Tesseract

If you haven't installed it yet:
1. Download from: https://github.com/UB-Mannheim/tesseract/wiki
2. Run the installer
3. Note the installation path (usually `C:\Program Files\Tesseract-OCR`)
4. Follow one of the options above to configure it

