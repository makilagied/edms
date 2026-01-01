import os
from typing import Dict, Optional, List
from pathlib import Path
import logging
from datetime import datetime

# Try to import magic, fallback to mimetypes if not available
try:
    import magic
    HAS_MAGIC = True
except ImportError:
    HAS_MAGIC = False
    import mimetypes

logger = logging.getLogger(__name__)

# OCR imports
try:
    import pytesseract
    from PIL import Image
    HAS_OCR = True
    
    # Try to auto-detect Tesseract path on Windows
    import platform
    
    if platform.system() == 'Windows':
        # Common Tesseract installation paths on Windows
        possible_paths = [
            r'C:\Program Files\Tesseract-OCR\tesseract.exe',
            r'C:\Program Files (x86)\Tesseract-OCR\tesseract.exe',
        ]
        
        # Try to get username for user-specific path
        try:
            username = os.getenv('USERNAME', '')
            if username:
                possible_paths.append(rf'C:\Users\{username}\AppData\Local\Programs\Tesseract-OCR\tesseract.exe')
        except:
            pass
        
        # Check if tesseract is already in PATH
        try:
            import shutil
            tesseract_path = shutil.which('tesseract')
            if tesseract_path:
                pytesseract.pytesseract.tesseract_cmd = tesseract_path
                logger.info(f"Found Tesseract in PATH: {tesseract_path}")
            else:
                # Try common installation paths
                found = False
                for path in possible_paths:
                    if os.path.exists(path):
                        pytesseract.pytesseract.tesseract_cmd = path
                        logger.info(f"Found Tesseract at: {path}")
                        found = True
                        break
                
                if not found:
                    # Try environment variable
                    tesseract_cmd = os.getenv('TESSERACT_CMD')
                    if tesseract_cmd and os.path.exists(tesseract_cmd):
                        pytesseract.pytesseract.tesseract_cmd = tesseract_cmd
                        logger.info(f"Using Tesseract from TESSERACT_CMD: {tesseract_cmd}")
                    else:
                        # Last resort: try to find it in Program Files (case-insensitive search)
                        import glob
                        try:
                            program_files_paths = [
                                r'C:\Program Files\Tesseract-OCR',
                                r'C:\Program Files (x86)\Tesseract-OCR'
                            ]
                            for pf_path in program_files_paths:
                                tesseract_exe = os.path.join(pf_path, 'tesseract.exe')
                                if os.path.exists(tesseract_exe):
                                    pytesseract.pytesseract.tesseract_cmd = tesseract_exe
                                    logger.info(f"Found Tesseract at: {tesseract_exe}")
                                    found = True
                                    break
                        except:
                            pass
                        
                        if not found:
                            logger.warning("Tesseract not found in PATH or common locations. Please set TESSERACT_CMD environment variable")
                            logger.warning(f"Checked paths: {possible_paths}")
                            logger.warning("Or manually set: pytesseract.pytesseract.tesseract_cmd = r'C:\\Program Files\\Tesseract-OCR\\tesseract.exe'")
        except Exception as e:
            logger.warning(f"Error detecting Tesseract path: {e}")
    
except ImportError:
    HAS_OCR = False
    logger.warning("OCR libraries not available. Install pytesseract and Pillow for OCR support.")

# PDF to image conversion
try:
    from pdf2image import convert_from_path
    HAS_PDF2IMAGE = True
except ImportError:
    HAS_PDF2IMAGE = False

# Word document processing
try:
    from docx import Document as DocxDocument
    HAS_DOCX = True
except ImportError:
    HAS_DOCX = False

# PowerPoint processing
try:
    from pptx import Presentation
    HAS_PPTX = True
except ImportError:
    HAS_PPTX = False

# Excel processing
try:
    import openpyxl
    HAS_XLSX = True
except ImportError:
    HAS_XLSX = False

# Metadata extraction
try:
    import ExifRead
    HAS_EXIF = True
except ImportError:
    HAS_EXIF = False

logger = logging.getLogger(__name__)


class DocumentProcessor:
    """Enhanced utility class for document processing, OCR, and metadata extraction"""
    
    @staticmethod
    def get_file_type(file_path: str) -> str:
        """Detect file MIME type"""
        if HAS_MAGIC:
            try:
                mime = magic.Magic(mime=True)
                return mime.from_file(file_path)
            except Exception as e:
                logger.warning(f"Error detecting file type with magic: {e}")
        
        # Fallback to mimetypes
        mime_type, _ = mimetypes.guess_type(file_path)
        return mime_type or "application/octet-stream"
    
    @staticmethod
    def get_file_type_from_buffer(buffer: bytes) -> str:
        """Detect file MIME type from buffer"""
        if HAS_MAGIC:
            try:
                mime = magic.Magic(mime=True)
                return mime.from_buffer(buffer)
            except Exception as e:
                logger.warning(f"Error detecting file type from buffer with magic: {e}")
        
        return "application/octet-stream"
    
    @staticmethod
    def extract_metadata(file_path: str, content_type: str) -> Dict:
        """Extract comprehensive metadata from file"""
        metadata = {}
        
        try:
            # Basic file metadata
            stat = os.stat(file_path)
            metadata.update({
                "size": stat.st_size,
                "created": datetime.fromtimestamp(stat.st_ctime).isoformat(),
                "modified": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                "accessed": datetime.fromtimestamp(stat.st_atime).isoformat(),
            })
        except Exception as e:
            logger.error(f"Error extracting basic metadata: {e}")
        
        # Image-specific metadata (EXIF)
        if content_type.startswith("image/") and HAS_EXIF:
            try:
                with open(file_path, 'rb') as f:
                    tags = ExifRead.process_file(f)
                    exif_data = {}
                    for tag in tags.keys():
                        if tag not in ('JPEGThumbnail', 'TIFFThumbnail', 'Filename', 'EXIF MakerNote'):
                            exif_data[tag] = str(tags[tag])
                    if exif_data:
                        metadata["exif"] = exif_data
            except Exception as e:
                logger.debug(f"Error extracting EXIF data: {e}")
        
        # PDF metadata
        if content_type == "application/pdf":
            try:
                import PyPDF2
                with open(file_path, 'rb') as f:
                    pdf_reader = PyPDF2.PdfReader(f)
                    pdf_metadata = pdf_reader.metadata
                    if pdf_metadata:
                        pdf_info = {}
                        if pdf_metadata.get("/Title"):
                            pdf_info["title"] = pdf_metadata["/Title"]
                        if pdf_metadata.get("/Author"):
                            pdf_info["author"] = pdf_metadata["/Author"]
                        if pdf_metadata.get("/Subject"):
                            pdf_info["subject"] = pdf_metadata["/Subject"]
                        if pdf_metadata.get("/Creator"):
                            pdf_info["creator"] = pdf_metadata["/Creator"]
                        if pdf_metadata.get("/Producer"):
                            pdf_info["producer"] = pdf_metadata["/Producer"]
                        if pdf_metadata.get("/CreationDate"):
                            pdf_info["creation_date"] = str(pdf_metadata["/CreationDate"])
                        if pdf_metadata.get("/ModDate"):
                            pdf_info["modification_date"] = str(pdf_metadata["/ModDate"])
                        pdf_info["page_count"] = len(pdf_reader.pages)
                        if pdf_info:
                            metadata["pdf_info"] = pdf_info
            except Exception as e:
                logger.debug(f"Error extracting PDF metadata: {e}")
        
        return metadata
    
    @staticmethod
    def extract_text_from_pdf(file_path: str, use_ocr: bool = False) -> Optional[str]:
        """Extract text from PDF file, optionally using OCR for scanned PDFs"""
        try:
            import PyPDF2
            text = ""
            logger.info(f"Attempting to extract text from PDF: {file_path}")
            
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                total_pages = len(pdf_reader.pages)
                logger.info(f"PDF has {total_pages} pages")
                
                for page_num, page in enumerate(pdf_reader.pages):
                    try:
                        page_text = page.extract_text()
                        if page_text and page_text.strip():
                            text += page_text + "\n"
                            logger.debug(f"Extracted {len(page_text)} characters from page {page_num+1}")
                        elif use_ocr and HAS_PDF2IMAGE and HAS_OCR:
                            # If page has no text, try OCR
                            logger.info(f"Page {page_num+1} has no text, attempting OCR...")
                            try:
                                images = convert_from_path(file_path, first_page=page_num+1, last_page=page_num+1, dpi=300)
                                if images:
                                    ocr_text = pytesseract.image_to_string(images[0])
                                    if ocr_text and ocr_text.strip():
                                        text += ocr_text + "\n"
                                        logger.info(f"OCR extracted {len(ocr_text)} characters from page {page_num+1}")
                                    else:
                                        logger.warning(f"OCR returned empty text for page {page_num+1}")
                                else:
                                    logger.warning(f"Failed to convert PDF page {page_num+1} to image for OCR")
                            except Exception as e:
                                logger.error(f"OCR failed for PDF page {page_num+1}: {e}", exc_info=True)
                        else:
                            if not use_ocr:
                                logger.warning(f"Page {page_num+1} has no extractable text and OCR is disabled")
                    except Exception as e:
                        logger.error(f"Error extracting text from PDF page {page_num+1}: {e}", exc_info=True)
                        continue
            
            if text.strip():
                logger.info(f"Successfully extracted {len(text)} characters from PDF")
                return text.strip()
            else:
                logger.warning(f"No text could be extracted from PDF: {file_path}")
                return None
        except ImportError as e:
            logger.error(f"PyPDF2 not available: {e}")
            return None
        except Exception as e:
            logger.error(f"Error extracting text from PDF: {e}", exc_info=True)
            return None
    
    @staticmethod
    def extract_text_from_image(file_path: str, preprocess: bool = True) -> Optional[str]:
        """Extract text from image using OCR with optional image preprocessing"""
        if not HAS_OCR:
            logger.warning("OCR not available. Install pytesseract for image text extraction.")
            return None
        
        try:
            logger.info(f"Attempting OCR on image: {file_path}")
            
            # Check if Tesseract is configured
            try:
                # Try to get Tesseract version to verify it's working
                tesseract_version = pytesseract.get_tesseract_version()
                logger.info(f"Tesseract version: {tesseract_version}")
            except Exception as e:
                logger.error(f"Tesseract not configured properly: {e}")
                logger.error(f"Tesseract command path: {getattr(pytesseract.pytesseract, 'tesseract_cmd', 'Not set')}")
                return None
            
            image = Image.open(file_path)
            original_size = image.size
            logger.info(f"Image opened: size={original_size}, mode={image.mode}")
            
            # Convert to RGB if necessary (for PNG with transparency, etc.)
            if image.mode != 'RGB':
                logger.info(f"Converting image from {image.mode} to RGB")
                image = image.convert('RGB')
            
            # Image preprocessing to improve OCR accuracy
            if preprocess:
                try:
                    from PIL import ImageEnhance, ImageFilter
                    import numpy as np
                    
                    logger.info("Applying image preprocessing...")
                    
                    # Convert to grayscale for better OCR results (sometimes)
                    gray_image = image.convert('L')
                    
                    # Enhance contrast
                    enhancer = ImageEnhance.Contrast(gray_image)
                    enhanced = enhancer.enhance(2.0)  # Increase contrast
                    
                    # Enhance sharpness
                    sharpness_enhancer = ImageEnhance.Sharpness(enhanced)
                    sharpened = sharpness_enhancer.enhance(2.0)
                    
                    # Apply slight blur to reduce noise
                    denoised = sharpened.filter(ImageFilter.MedianFilter(size=3))
                    
                    # Resize if image is too small (OCR works better on larger images)
                    width, height = denoised.size
                    if width < 600 or height < 600:
                        scale_factor = max(600 / width, 600 / height)
                        new_width = int(width * scale_factor)
                        new_height = int(height * scale_factor)
                        logger.info(f"Resizing image from {width}x{height} to {new_width}x{new_height}")
                        denoised = denoised.resize((new_width, new_height), Image.LANCZOS)
                    
                    # Convert back to RGB for pytesseract
                    image = denoised.convert('RGB')
                    logger.info("Image preprocessing completed")
                except ImportError:
                    logger.warning("Image preprocessing requires numpy. Using original image.")
                except Exception as e:
                    logger.warning(f"Error during image preprocessing: {e}. Using original image.")
            
            # Try multiple OCR configurations for better results
            texts = []
            
            # Standard OCR
            logger.info("Performing OCR (standard mode)...")
            try:
                text_standard = pytesseract.image_to_string(image, lang='eng')
                if text_standard and text_standard.strip():
                    texts.append(('standard', text_standard.strip()))
                    logger.info(f"Standard OCR extracted {len(text_standard.strip())} characters")
            except Exception as e:
                logger.debug(f"Standard OCR failed: {e}")
            
            # Try with different page segmentation modes
            psm_modes = [
                (6, 'Uniform block of text'),
                (11, 'Sparse text'),
                (12, 'Sparse text with OSD'),
                (7, 'Single text line'),
            ]
            
            # Character whitelist for OCR (escaped properly)
            char_whitelist = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,;:!?()[]{}+-*/=<>"\''
            
            for psm, description in psm_modes:
                try:
                    logger.info(f"Trying OCR with PSM {psm} ({description})...")
                    config_str = f'--psm {psm} -c tessedit_char_whitelist={char_whitelist}'
                    text_psm = pytesseract.image_to_string(image, config=config_str)
                    if text_psm and text_psm.strip():
                        texts.append((f'psm{psm}', text_psm.strip()))
                        logger.info(f"PSM {psm} extracted {len(text_psm.strip())} characters")
                except Exception as e:
                    logger.debug(f"PSM {psm} OCR failed: {e}")
            
            # Return the longest extracted text (most likely to be complete)
            if texts:
                best_text = max(texts, key=lambda x: len(x[1]))
                logger.info(f"Best OCR result: {best_text[0]} with {len(best_text[1])} characters")
                return best_text[1]
            else:
                logger.warning("OCR returned empty text from all modes - image might not contain readable text")
                logger.warning("This could mean: image has no text, text is too small, or image quality is poor")
                return None
                
        except pytesseract.TesseractNotFoundError as e:
            logger.error(f"Tesseract not found: {e}")
            logger.error("Please install Tesseract OCR or set TESSERACT_CMD environment variable")
            return None
        except Exception as e:
            logger.error(f"Error extracting text from image with OCR: {e}", exc_info=True)
            return None
    
    @staticmethod
    def extract_text_from_docx(file_path: str) -> Optional[str]:
        """Extract text from Word document (.docx)"""
        if not HAS_DOCX:
            logger.warning("python-docx not available for Word document processing")
            return None
        
        try:
            doc = DocxDocument(file_path)
            text_parts = []
            
            # Extract text from paragraphs
            for paragraph in doc.paragraphs:
                if paragraph.text.strip():
                    text_parts.append(paragraph.text)
            
            # Extract text from tables
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text.strip():
                            text_parts.append(cell.text)
            
            text = "\n".join(text_parts)
            return text.strip() if text.strip() else None
        except Exception as e:
            logger.error(f"Error extracting text from DOCX: {e}")
            return None
    
    @staticmethod
    def extract_text_from_pptx(file_path: str) -> Optional[str]:
        """Extract text from PowerPoint presentation (.pptx)"""
        if not HAS_PPTX:
            logger.warning("python-pptx not available for PowerPoint processing")
            return None
        
        try:
            prs = Presentation(file_path)
            text_parts = []
            
            for slide_num, slide in enumerate(prs.slides):
                for shape in slide.shapes:
                    if hasattr(shape, "text") and shape.text.strip():
                        text_parts.append(shape.text)
            
            text = "\n".join(text_parts)
            return text.strip() if text.strip() else None
        except Exception as e:
            logger.error(f"Error extracting text from PPTX: {e}")
            return None
    
    @staticmethod
    def extract_text_from_xlsx(file_path: str) -> Optional[str]:
        """Extract text from Excel spreadsheet (.xlsx)"""
        if not HAS_XLSX:
            logger.warning("openpyxl not available for Excel processing")
            return None
        
        try:
            workbook = openpyxl.load_workbook(file_path, data_only=True)
            text_parts = []
            
            for sheet_name in workbook.sheetnames:
                sheet = workbook[sheet_name]
                text_parts.append(f"Sheet: {sheet_name}")
                
                for row in sheet.iter_rows(values_only=True):
                    row_data = [str(cell) if cell is not None else "" for cell in row]
                    if any(row_data):  # Skip empty rows
                        text_parts.append("\t".join(row_data))
                
                text_parts.append("")  # Empty line between sheets
            
            text = "\n".join(text_parts)
            return text.strip() if text.strip() else None
        except Exception as e:
            logger.error(f"Error extracting text from XLSX: {e}")
            return None
    
    @staticmethod
    def extract_text_from_txt(file_path: str) -> Optional[str]:
        """Extract text from plain text file"""
        try:
            # Try different encodings
            encodings = ['utf-8', 'latin-1', 'cp1252', 'iso-8859-1']
            for encoding in encodings:
                try:
                    with open(file_path, 'r', encoding=encoding) as f:
                        text = f.read()
                        return text.strip() if text.strip() else None
                except UnicodeDecodeError:
                    continue
            
            # If all encodings fail, try binary mode
            with open(file_path, 'rb') as f:
                text = f.read().decode('utf-8', errors='ignore')
                return text.strip() if text.strip() else None
        except Exception as e:
            logger.error(f"Error extracting text from TXT: {e}")
            return None
    
    @staticmethod
    def process_document(file_path: str, content_type: str, use_ocr_for_images: bool = True, 
                        use_ocr_for_pdfs: bool = False) -> Dict:
        """
        Process document and extract comprehensive information including text and metadata
        
        Args:
            file_path: Path to the document file
            content_type: MIME type of the document
            use_ocr_for_images: Whether to use OCR on images
            use_ocr_for_pdfs: Whether to use OCR on PDFs (for scanned PDFs)
        """
        metadata = DocumentProcessor.extract_metadata(file_path, content_type)
        extracted_text = None
        
        # Extract text based on file type
        if content_type == "application/pdf":
            extracted_text = DocumentProcessor.extract_text_from_pdf(file_path, use_ocr=use_ocr_for_pdfs)
        elif content_type.startswith("image/"):
            if use_ocr_for_images:
                # Use preprocessing for better OCR results
                extracted_text = DocumentProcessor.extract_text_from_image(file_path, preprocess=True)
        elif content_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            extracted_text = DocumentProcessor.extract_text_from_docx(file_path)
        elif content_type == "application/msword":
            # Old .doc format - would need additional library like python-docx2txt
            logger.warning("Legacy .doc format not fully supported. Consider converting to .docx")
        elif content_type == "application/vnd.openxmlformats-officedocument.presentationml.presentation":
            extracted_text = DocumentProcessor.extract_text_from_pptx(file_path)
        elif content_type == "application/vnd.ms-powerpoint":
            logger.warning("Legacy .ppt format not fully supported. Consider converting to .pptx")
        elif content_type in ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             "application/vnd.ms-excel"]:
            extracted_text = DocumentProcessor.extract_text_from_xlsx(file_path)
        elif content_type == "text/plain":
            extracted_text = DocumentProcessor.extract_text_from_txt(file_path)
        elif content_type == "text/csv":
            extracted_text = DocumentProcessor.extract_text_from_txt(file_path)
        
        # Store word count and other statistics
        text_stats = {}
        if extracted_text:
            words = extracted_text.split()
            text_stats = {
                "word_count": len(words),
                "character_count": len(extracted_text),
                "character_count_no_spaces": len(extracted_text.replace(" ", "")),
                "paragraph_count": len([p for p in extracted_text.split("\n\n") if p.strip()]),
            }
        
        return {
            "metadata": metadata,
            "extracted_text": extracted_text,
            "text_stats": text_stats,
            "content_type": content_type,
            "processed_at": datetime.now().isoformat()
        }
    
    @staticmethod
    def is_supported_file(filename: str) -> bool:
        """Check if file type is supported"""
        supported_extensions = {
            '.pdf', '.doc', '.docx', '.txt', '.rtf',
            '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.webp',
            '.xls', '.xlsx', '.csv',
            '.ppt', '.pptx',
            '.zip', '.rar', '.7z'
        }
        return Path(filename).suffix.lower() in supported_extensions
