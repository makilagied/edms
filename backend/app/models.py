from sqlalchemy import Column, Integer, String, DateTime, Text, Float, LargeBinary
from sqlalchemy.sql import func
from sqlalchemy import Index
from app.database import Base


class Document(Base):
    __tablename__ = "documents"
    
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, index=True)
    original_filename = Column(String, index=True)
    file_path = Column(String, unique=True, index=True)
    content_type = Column(String, index=True)
    file_size = Column(Integer)
    bucket_name = Column(String)
    description = Column(Text, nullable=True)
    tags = Column(String, nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Enhanced metadata fields for AI processing and search
    extracted_text = Column(Text, nullable=True, index=True)  # Indexed for full-text search
    metadata_json = Column(Text, nullable=True)
    processed = Column(Integer, default=0)  # 0: not processed, 1: processed
    
    # Additional fields for better indexing and search
    searchable_text = Column(Text, nullable=True)  # Combined searchable text (filename + description + tags + extracted_text)
    word_count = Column(Integer, nullable=True)
    character_count = Column(Integer, nullable=True)
    
    # Document binary storage (optional, for advanced search features)
    # Uncomment if you want to store document binaries in database
    # document_binary = Column(LargeBinary, nullable=True)
    
    # Processing metadata
    processing_status = Column(String, default="pending")  # pending, processing, completed, failed
    processing_error = Column(Text, nullable=True)
    processed_at = Column(DateTime(timezone=True), nullable=True)

# Create full-text search index (SQLite doesn't support full-text search directly, 
# but we can create indexes on searchable fields)
# For PostgreSQL, you could use: Index('idx_document_search', 'extracted_text', postgresql_using='gin')

