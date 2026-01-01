"""
Utility script to re-process existing documents that may not have been indexed correctly
This is useful if documents were uploaded before the enhanced processing was implemented
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from sqlalchemy.orm import Session
from app.database import get_db
from app import models, crud
from app.document_processor import DocumentProcessor
from app.minio_client import minio_client
import tempfile
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def reprocess_document(db: Session, document: models.Document, reprocess_all: bool = False):
    """Reprocess a single document"""
    try:
        # Skip if already processed and we're not reprocessing all
        if document.processed == 1 and not reprocess_all:
            logger.info(f"Skipping document {document.id} - already processed")
            return True
        
        logger.info(f"Processing document {document.id}: {document.original_filename}")
        
        # Download file from MinIO to temp location
        with tempfile.NamedTemporaryFile(delete=False, suffix=Path(document.original_filename).suffix) as temp_file:
            temp_path = temp_file.name
            
            try:
                # Get file from MinIO
                file_obj = minio_client.get_file_object(document.file_path)
                temp_file.write(file_obj.read())
                file_obj.close()
                file_obj.release_conn()
                
                # Process document
                use_ocr_for_images = True
                use_ocr_for_pdfs = True
                
                processed_data = DocumentProcessor.process_document(
                    temp_path,
                    document.content_type,
                    use_ocr_for_images=use_ocr_for_images,
                    use_ocr_for_pdfs=use_ocr_for_pdfs
                )
                
                # Update database
                crud.update_document_processing(
                    db=db,
                    document_id=document.id,
                    extracted_text=processed_data.get("extracted_text"),
                    metadata_json=processed_data.get("metadata"),
                    text_stats=processed_data.get("text_stats"),
                    processing_status="completed"
                )
                
                logger.info(f"Successfully processed document {document.id}")
                return True
                
            except Exception as e:
                logger.error(f"Error processing document {document.id}: {e}")
                crud.update_document_processing(
                    db=db,
                    document_id=document.id,
                    processing_status="failed",
                    processing_error=str(e)
                )
                return False
            finally:
                # Clean up temp file
                if Path(temp_path).exists():
                    Path(temp_path).unlink()
                    
    except Exception as e:
        logger.error(f"Error reprocessing document {document.id}: {e}")
        return False


def reprocess_all_documents(reprocess_all: bool = False):
    """Reprocess all documents in the database"""
    db: Session = next(get_db())
    
    try:
        # Get all documents
        documents = db.query(models.Document).all()
        total = len(documents)
        
        logger.info(f"Found {total} documents to process")
        
        success_count = 0
        fail_count = 0
        skip_count = 0
        
        for doc in documents:
            result = reprocess_document(db, doc, reprocess_all)
            if result:
                success_count += 1
            elif doc.processed == 1:
                skip_count += 1
            else:
                fail_count += 1
        
        logger.info(f"\nProcessing complete:")
        logger.info(f"  Success: {success_count}")
        logger.info(f"  Failed: {fail_count}")
        logger.info(f"  Skipped: {skip_count}")
        
    finally:
        db.close()


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Reprocess documents for enhanced search')
    parser.add_argument('--all', action='store_true', help='Reprocess all documents, even if already processed')
    parser.add_argument('--id', type=int, help='Reprocess specific document by ID')
    
    args = parser.parse_args()
    
    if args.id:
        db: Session = next(get_db())
        try:
            document = db.query(models.Document).filter(models.Document.id == args.id).first()
            if document:
                reprocess_document(db, document, reprocess_all=True)
            else:
                logger.error(f"Document with ID {args.id} not found")
        finally:
            db.close()
    else:
        reprocess_all_documents(reprocess_all=args.all)

