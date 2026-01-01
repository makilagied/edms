from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class DocumentBase(BaseModel):
    filename: str
    description: Optional[str] = None
    tags: Optional[str] = None


class DocumentCreate(DocumentBase):
    pass


class DocumentResponse(DocumentBase):
    id: int
    original_filename: str
    file_path: str
    content_type: str
    file_size: int
    bucket_name: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    processed: int
    processing_status: Optional[str] = None
    word_count: Optional[int] = None
    character_count: Optional[int] = None
    processed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class DocumentUpload(BaseModel):
    description: Optional[str] = None
    tags: Optional[str] = None


class DocumentSearch(BaseModel):
    query: Optional[str] = None
    tags: Optional[str] = None
    content_type: Optional[str] = None
    limit: int = 50
    offset: int = 0

