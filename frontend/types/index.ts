export interface Document {
  id: number;
  filename: string;
  original_filename: string;
  file_path: string;
  content_type: string;
  file_size: number;
  bucket_name: string;
  description?: string;
  tags?: string;
  created_at: string;
  updated_at?: string;
  processed: number;
}

export interface DocumentCreate {
  filename: string;
  description?: string;
  tags?: string;
}

export interface DocumentSearch {
  query?: string;
  tags?: string;
  content_type?: string;
  limit?: number;
  offset?: number;
}

export interface Stats {
  total_documents: number;
  total_size: number;
  total_size_mb: number;
  content_types: Record<string, number>;
}

export interface PreviewResponse {
  url: string;
  expires_in: number;
}

export interface DocumentDebugInfo {
  id: number;
  filename: string;
  content_type: string;
  processed: number;
  processing_status?: string;
  has_extracted_text: boolean;
  extracted_text_length: number;
  has_searchable_text: boolean;
  searchable_text_length: number;
  extracted_text_preview?: string;
  searchable_text_preview?: string;
  word_count?: number;
  character_count?: number;
  processing_error?: string;
  metadata?: any;
}

