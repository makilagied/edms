from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func
from app import models, schemas
from typing import List, Optional
import json


def create_document(db: Session, document: schemas.DocumentCreate, 
                   file_path: str, original_filename: str, 
                   content_type: str, file_size: int, bucket_name: str) -> models.Document:
    """Create a new document record"""
    db_document = models.Document(
        filename=document.filename,
        original_filename=original_filename,
        file_path=file_path,
        content_type=content_type,
        file_size=file_size,
        bucket_name=bucket_name,
        description=document.description,
        tags=document.tags
    )
    db.add(db_document)
    db.commit()
    db.refresh(db_document)
    return db_document


def get_document(db: Session, document_id: int) -> Optional[models.Document]:
    """Get a document by ID"""
    return db.query(models.Document).filter(models.Document.id == document_id).first()


def get_documents(db: Session, skip: int = 0, limit: int = 100) -> List[models.Document]:
    """Get all documents with pagination"""
    return db.query(models.Document).offset(skip).limit(limit).all()


def search_documents(db: Session, query: Optional[str] = None, 
                    tags: Optional[str] = None, 
                    content_type: Optional[str] = None,
                    skip: int = 0, limit: int = 50) -> List[models.Document]:
    """
    Enhanced search documents by query, tags, or content type
    Uses searchable_text field for better full-text search with case-insensitive matching
    """
    q = db.query(models.Document)
    
    if query:
        query_lower = query.lower().strip()
        query_original = query.strip()
        
        # Build OR conditions - document matches if ANY of these fields contain the query
        # But we only check fields that actually have values (not None)
        conditions = []
        
        # Search in searchable_text if it exists and contains the query
        conditions.append(
            and_(
                models.Document.searchable_text.isnot(None),
                func.lower(models.Document.searchable_text).contains(query_lower)
            )
        )
        
        # Search in filename fields
        conditions.append(func.lower(models.Document.filename).contains(query_lower))
        conditions.append(func.lower(models.Document.original_filename).contains(query_lower))
        
        # Search in description if it exists
        conditions.append(
            and_(
                models.Document.description.isnot(None),
                func.lower(models.Document.description).contains(query_lower)
            )
        )
        
        # Search in extracted_text if it exists
        conditions.append(
            and_(
                models.Document.extracted_text.isnot(None),
                func.lower(models.Document.extracted_text).contains(query_lower)
            )
        )
        
        # Search in tags if they exist
        conditions.append(
            and_(
                models.Document.tags.isnot(None),
                func.lower(models.Document.tags).contains(query_lower)
            )
        )
        
        # Apply the OR filter - document matches if ANY condition is true
        q = q.filter(or_(*conditions))
    
    if tags:
        tag_list = [tag.strip() for tag in tags.split(",")]
        tag_conditions = []
        for tag in tag_list:
            tag_lower = tag.lower()
            tag_conditions.append(func.lower(models.Document.tags).contains(tag_lower))
            tag_conditions.append(func.lower(models.Document.searchable_text).contains(tag_lower))
        if tag_conditions:
            q = q.filter(or_(*tag_conditions))
    
    if content_type:
        q = q.filter(models.Document.content_type == content_type)
    
    # Note: Search includes all documents (even if processing failed)
    # This allows searching documents that have text extracted
    
    return q.order_by(models.Document.created_at.desc()).offset(skip).limit(limit).all()


def update_document(db: Session, document_id: int, 
                   document_update: schemas.DocumentCreate) -> Optional[models.Document]:
    """Update document metadata"""
    db_document = get_document(db, document_id)
    if db_document:
        if document_update.description is not None:
            db_document.description = document_update.description
        if document_update.tags is not None:
            db_document.tags = document_update.tags
        if document_update.filename is not None:
            db_document.filename = document_update.filename
        db.commit()
        db.refresh(db_document)
    return db_document


def delete_document(db: Session, document_id: int) -> bool:
    """Delete a document"""
    db_document = get_document(db, document_id)
    if db_document:
        db.delete(db_document)
        db.commit()
        return True
    return False


def update_document_processing(db: Session, document_id: int, 
                              extracted_text: Optional[str] = None,
                              metadata_json: Optional[dict] = None,
                              text_stats: Optional[dict] = None,
                              processing_status: str = "completed",
                              processing_error: Optional[str] = None):
    """Update document with processed information"""
    from datetime import datetime
    
    db_document = get_document(db, document_id)
    if db_document:
        # Always update extracted_text, even if None (to handle cases where extraction failed)
        if extracted_text is not None:
            db_document.extracted_text = extracted_text
        
        # Build searchable text combining all searchable fields (even if extracted_text is None)
        searchable_parts = []
        if db_document.original_filename:
            searchable_parts.append(db_document.original_filename)
        if db_document.description:
            searchable_parts.append(db_document.description)
        if db_document.tags:
            searchable_parts.append(db_document.tags)
        if db_document.extracted_text:
            searchable_parts.append(db_document.extracted_text)
        
        # Create lowercase searchable text with spaces for better matching
        db_document.searchable_text = " ".join(searchable_parts).lower().strip() if searchable_parts else None
        
        if metadata_json is not None:
            db_document.metadata_json = json.dumps(metadata_json)
        
        if text_stats:
            db_document.word_count = text_stats.get("word_count")
            db_document.character_count = text_stats.get("character_count")
        
        db_document.processing_status = processing_status
        db_document.processed = 1 if processing_status == "completed" else 0
        db_document.processed_at = datetime.now()
        
        if processing_error:
            db_document.processing_error = processing_error
        
        db.commit()
        db.refresh(db_document)
    return db_document

