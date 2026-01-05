from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import uuid
import tempfile
import logging
from pathlib import Path

from app import crud, models, schemas
from app.database import get_db, engine, Base
from app.minio_client import minio_client
from app.document_processor import DocumentProcessor
from app.config import settings

# Create database tables
Base.metadata.create_all(bind=engine)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Document Management System API",
    description="A document management system API using MinIO and Python",
    version="1.0.0"
)

# CORS middleware - Allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        os.getenv("FRONTEND_URL", "http://localhost:3000"),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create temp directory for file processing
TEMP_DIR = Path("temp")
TEMP_DIR.mkdir(exist_ok=True)


@app.get("/")
async def root():
    """API root endpoint"""
    return {
        "message": "Document Management System API",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "running"
    }


@app.post("/api/documents/upload", response_model=schemas.DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    description: Optional[str] = Query(None),
    tags: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Upload a document to the system with enhanced processing"""
    temp_file_path = None
    try:
        # Validate file
        if not DocumentProcessor.is_supported_file(file.filename):
            raise HTTPException(
                status_code=400,
                detail="File type not supported"
            )
        
        # Generate unique filename
        file_extension = Path(file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        object_name = f"documents/{unique_filename}"
        
        # Save file temporarily
        temp_file_path = TEMP_DIR / unique_filename
        with open(temp_file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Detect content type
        content_type = DocumentProcessor.get_file_type(str(temp_file_path))
        file_size = os.path.getsize(temp_file_path)
        
        # Upload to MinIO
        with open(temp_file_path, "rb") as file_obj:
            minio_client.upload_file_object(
                file_obj,
                object_name,
                file_size,
                content_type
            )
        
        # Create database record first
        document_data = schemas.DocumentCreate(
            filename=unique_filename,
            description=description,
            tags=tags
        )
        
        db_document = crud.create_document(
            db=db,
            document=document_data,
            file_path=object_name,
            original_filename=file.filename,
            content_type=content_type,
            file_size=file_size,
            bucket_name=minio_client.bucket_name
        )
        
        # Update processing status to processing
        db_document.processing_status = "processing"
        db.commit()
        db.refresh(db_document)
        
        # Process document (extract text, metadata) with enhanced processing
        try:
            # Determine if OCR should be used
            use_ocr_for_images = True
            use_ocr_for_pdfs = True  # Can be made configurable
            
            processed_data = DocumentProcessor.process_document(
                str(temp_file_path),
                content_type,
                use_ocr_for_images=use_ocr_for_images,
                use_ocr_for_pdfs=use_ocr_for_pdfs
        )
        
        # Update with processed data
            crud.update_document_processing(
                db=db,
                document_id=db_document.id,
                extracted_text=processed_data.get("extracted_text"),
                metadata_json=processed_data.get("metadata"),
                text_stats=processed_data.get("text_stats"),
                processing_status="completed"
            )
            
            # Reload document to get updated data
            db.refresh(db_document)
        except Exception as processing_error:
            logger.error(f"Error processing document {db_document.id}: {processing_error}", exc_info=True)
            error_message = str(processing_error)
            # Include traceback for better debugging
            import traceback
            error_details = traceback.format_exc()
            logger.error(f"Full error traceback:\n{error_details}")
            
            crud.update_document_processing(
                db=db,
                document_id=db_document.id,
                processing_status="failed",
                processing_error=error_message
            )
            # Document upload succeeded, but processing failed - still return the document
        
        # Clean up temp file
        if temp_file_path and os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        
        return db_document
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading document: {e}")
        if temp_file_path and os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/documents", response_model=List[schemas.DocumentResponse])
async def list_documents(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """List all documents with pagination"""
    documents = crud.get_documents(db=db, skip=skip, limit=limit)
    return documents


@app.get("/api/documents/{document_id}", response_model=schemas.DocumentResponse)
async def get_document(
    document_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific document by ID"""
    document = crud.get_document(db=db, document_id=document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@app.get("/api/documents/{document_id}/download")
async def download_document(
    document_id: int,
    db: Session = Depends(get_db)
):
    """Download a document"""
    document = crud.get_document(db=db, document_id=document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    
    try:
        # Use the bucket name from the document, or fall back to default
        bucket_name = document.bucket_name or minio_client.bucket_name
        
        # Check if file exists in MinIO
        if not minio_client.file_exists(document.file_path, bucket_name=bucket_name):
            logger.error(f"File not found in MinIO: {document.file_path} in bucket {bucket_name} for document {document_id}")
            raise HTTPException(
                status_code=404, 
                detail=f"File not found in storage. Path: {document.file_path}, Bucket: {bucket_name}"
            )
        
        # Get file from MinIO
        file_obj = minio_client.get_file_object(document.file_path, bucket_name=bucket_name)
        
        # Create temporary file
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=Path(document.original_filename).suffix)
        temp_file.write(file_obj.read())
        temp_file.close()
        
        file_obj.close()
        file_obj.release_conn()
        
        return FileResponse(
            temp_file.name,
            filename=document.original_filename,
            media_type=document.content_type
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error downloading document {document_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error downloading document: {str(e)}")


@app.get("/api/documents/{document_id}/preview")
async def preview_document(
    document_id: int,
    expires_seconds: int = Query(3600, ge=60, le=86400),
    db: Session = Depends(get_db)
):
    """Get a presigned URL for document preview"""
    document = crud.get_document(db=db, document_id=document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    
    try:
        # Use the bucket name from the document, or fall back to default
        bucket_name = document.bucket_name or minio_client.bucket_name
        
        # Check if file exists in MinIO
        if not minio_client.file_exists(document.file_path, bucket_name=bucket_name):
            logger.error(f"File not found in MinIO: {document.file_path} in bucket {bucket_name} for document {document_id}")
            raise HTTPException(
                status_code=404, 
                detail=f"File not found in storage. Path: {document.file_path}, Bucket: {bucket_name}"
            )
        
        url = minio_client.get_presigned_url(
            document.file_path,
            expires_seconds=expires_seconds,
            bucket_name=bucket_name
        )
        logger.info(f"Generated preview URL for document {document_id}: {document.file_path} in bucket {bucket_name}")
        return {"url": url, "expires_in": expires_seconds}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating preview URL for document {document_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Error generating preview URL: {str(e)}")


@app.post("/api/documents/search", response_model=List[schemas.DocumentResponse])
async def search_documents(
    search: schemas.DocumentSearch,
    db: Session = Depends(get_db)
):
    """Search documents"""
    documents = crud.search_documents(
        db=db,
        query=search.query,
        tags=search.tags,
        content_type=search.content_type,
        skip=search.offset,
        limit=search.limit
    )
    return documents


@app.put("/api/documents/{document_id}", response_model=schemas.DocumentResponse)
async def update_document(
    document_id: int,
    document_update: schemas.DocumentCreate,
    db: Session = Depends(get_db)
):
    """Update document metadata"""
    document = crud.update_document(
        db=db,
        document_id=document_id,
        document_update=document_update
    )
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@app.delete("/api/documents/{document_id}")
async def delete_document(
    document_id: int,
    db: Session = Depends(get_db)
):
    """Delete a document"""
    document = crud.get_document(db=db, document_id=document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    
    try:
        # Use the bucket name from the document, or fall back to default
        bucket_name = document.bucket_name or minio_client.bucket_name
        
        # Delete from MinIO
        minio_client.delete_file(document.file_path, bucket_name=bucket_name)
        
        # Delete from database
        crud.delete_document(db=db, document_id=document_id)
        
        return {"message": "Document deleted successfully"}
    except Exception as e:
        logger.error(f"Error deleting document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/stats")
async def get_stats(db: Session = Depends(get_db)):
    """Get system statistics"""
    from sqlalchemy import func
    
    total_documents = db.query(func.count(models.Document.id)).scalar()
    total_size = db.query(func.sum(models.Document.file_size)).scalar() or 0
    
    # Count by content type
    content_types = db.query(
        models.Document.content_type,
        func.count(models.Document.id)
    ).group_by(models.Document.content_type).all()
    
    # Count processed vs unprocessed
    processed_count = db.query(func.count(models.Document.id)).filter(models.Document.processed == 1).scalar()
    documents_with_text = db.query(func.count(models.Document.id)).filter(models.Document.extracted_text.isnot(None)).scalar()
    
    return {
        "total_documents": total_documents,
        "total_size": total_size,
        "total_size_mb": round(total_size / (1024 * 1024), 2),
        "content_types": {ct: count for ct, count in content_types},
        "processed_documents": processed_count,
        "documents_with_text": documents_with_text
    }


@app.get("/api/documents/{document_id}/verify")
async def verify_document(
    document_id: int,
    db: Session = Depends(get_db)
):
    """Verify if document file exists in MinIO storage"""
    document = crud.get_document(db=db, document_id=document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    
    try:
        # Use the bucket name from the document, or fall back to default
        bucket_name = document.bucket_name or minio_client.bucket_name
        
        # Check if file exists
        exists = minio_client.file_exists(document.file_path, bucket_name=bucket_name)
        
        # List files in MinIO to see what's actually there
        all_files = minio_client.list_files(prefix="documents/", bucket_name=bucket_name)
        
        return {
            "document_id": document_id,
            "file_path_in_db": document.file_path,
            "bucket_name_in_db": document.bucket_name,
            "bucket_name_used": bucket_name,
            "file_exists_in_minio": exists,
            "total_files_in_bucket": len(all_files),
            "sample_files": all_files[:10] if all_files else []
        }
    except Exception as e:
        logger.error(f"Error verifying document {document_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/documents/{document_id}/debug")
async def debug_document(
    document_id: int,
    db: Session = Depends(get_db)
):
    """Debug endpoint to check document processing status and extracted text"""
    document = crud.get_document(db=db, document_id=document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    
    import json
    metadata = None
    if document.metadata_json:
        try:
            metadata = json.loads(document.metadata_json)
        except:
            metadata = document.metadata_json
    
    return {
        "id": document.id,
        "filename": document.original_filename,
        "content_type": document.content_type,
        "processed": document.processed,
        "processing_status": document.processing_status,
        "has_extracted_text": bool(document.extracted_text),
        "extracted_text_length": len(document.extracted_text) if document.extracted_text else 0,
        "has_searchable_text": bool(document.searchable_text),
        "searchable_text_length": len(document.searchable_text) if document.searchable_text else 0,
        "extracted_text_preview": document.extracted_text[:500] if document.extracted_text else None,
        "searchable_text_preview": document.searchable_text[:500] if document.searchable_text else None,
        "word_count": document.word_count,
        "character_count": document.character_count,
        "processing_error": document.processing_error,
        "metadata": metadata
    }


@app.post("/api/documents/{document_id}/reprocess")
async def reprocess_document(
    document_id: int,
    use_ocr: bool = Query(True, description="Use OCR for PDFs and images"),
    db: Session = Depends(get_db)
):
    """Reprocess a document to extract text and metadata"""
    document = crud.get_document(db=db, document_id=document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    
    try:
        # Use the bucket name from the document, or fall back to default
        bucket_name = document.bucket_name or minio_client.bucket_name
        
        # Download file from MinIO
        file_obj = minio_client.get_file_object(document.file_path, bucket_name=bucket_name)
        
        # Save to temp location
        file_extension = Path(document.original_filename).suffix
        temp_file_path = TEMP_DIR / f"reprocess_{document_id}{file_extension}"
        
        with open(temp_file_path, "wb") as f:
            f.write(file_obj.read())
        
        file_obj.close()
        file_obj.release_conn()
        
        # Update status to processing
        document.processing_status = "processing"
        db.commit()
        db.refresh(document)
        
        try:
            # Process document
            processed_data = DocumentProcessor.process_document(
                str(temp_file_path),
                document.content_type,
                use_ocr_for_images=use_ocr,
                use_ocr_for_pdfs=use_ocr
            )
            
            # Update with processed data
            crud.update_document_processing(
                db=db,
                document_id=document.id,
                extracted_text=processed_data.get("extracted_text"),
                metadata_json=processed_data.get("metadata"),
                text_stats=processed_data.get("text_stats"),
                processing_status="completed"
            )
            
            # Reload document
            db.refresh(document)
            
            return {
                "message": "Document reprocessed successfully",
                "extracted_text_length": len(document.extracted_text) if document.extracted_text else 0,
                "word_count": document.word_count
            }
            
        except Exception as processing_error:
            logger.error(f"Error reprocessing document {document.id}: {processing_error}", exc_info=True)
            crud.update_document_processing(
                db=db,
                document_id=document.id,
                processing_status="failed",
                processing_error=str(processing_error)
            )
            raise HTTPException(status_code=500, detail=f"Processing failed: {str(processing_error)}")
        finally:
            # Clean up temp file
            if temp_file_path.exists():
                os.remove(temp_file_path)
    
    except Exception as e:
        logger.error(f"Error reprocessing document: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    from app.config import settings
    uvicorn.run(app, host=settings.host, port=settings.port)

