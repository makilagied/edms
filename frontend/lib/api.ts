import axios from 'axios';
import type { Document, DocumentCreate, DocumentSearch, Stats, PreviewResponse, DocumentDebugInfo } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      const networkError = new Error(`Cannot connect to backend API at ${API_URL}. Please make sure the backend server is running.`);
      (networkError as any).code = error.code;
      return Promise.reject(networkError);
    }
    
    // Handle validation errors from FastAPI/Pydantic
    if (error.response?.data?.detail) {
      const detail = error.response.data.detail;
      // If detail is an array (validation errors), format it
      if (Array.isArray(detail)) {
        const formattedErrors = detail.map((err: any) => {
          if (typeof err === 'string') return err;
          const loc = Array.isArray(err.loc) ? err.loc.join('.') : '';
          const msg = err.msg || 'Validation error';
          return `${loc}: ${msg}`;
        }).join('; ');
        error.response.data.formattedDetail = formattedErrors;
      }
    }
    
    return Promise.reject(error);
  }
);

export const documentAPI = {
  // Get all documents
  async getDocuments(skip = 0, limit = 100): Promise<Document[]> {
    const response = await api.get<Document[]>('/api/documents', {
      params: { skip, limit },
    });
    return response.data;
  },

  // Get single document
  async getDocument(id: number): Promise<Document> {
    const response = await api.get<Document>(`/api/documents/${id}`);
    return response.data;
  },

  // Upload document
  async uploadDocument(
    file: File,
    description?: string,
    tags?: string
  ): Promise<Document> {
    const formData = new FormData();
    formData.append('file', file);
    
    const params = new URLSearchParams();
    if (description) params.append('description', description);
    if (tags) params.append('tags', tags);

    const response = await api.post<Document>(
      `/api/documents/upload?${params.toString()}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Update document
  async updateDocument(
    id: number,
    data: DocumentCreate
  ): Promise<Document> {
    const response = await api.put<Document>(`/api/documents/${id}`, data);
    return response.data;
  },

  // Delete document
  async deleteDocument(id: number): Promise<void> {
    await api.delete(`/api/documents/${id}`);
  },

  // Search documents
  async searchDocuments(search: DocumentSearch): Promise<Document[]> {
    const response = await api.post<Document[]>('/api/documents/search', search);
    return response.data;
  },

  // Get preview URL
  async getPreview(id: number, expiresSeconds = 3600): Promise<PreviewResponse> {
    const response = await api.get<PreviewResponse>(
      `/api/documents/${id}/preview`,
      {
        params: { expires_seconds: expiresSeconds },
      }
    );
    return response.data;
  },

  // Download document
  async downloadDocument(id: number): Promise<Blob> {
    const response = await api.get(`/api/documents/${id}/download`, {
      responseType: 'blob',
      headers: {
        'Accept': '*/*',
      },
    });
    
    // Check if response is actually a blob
    if (!(response.data instanceof Blob)) {
      throw new Error('Invalid response type: expected Blob');
    }
    
    return response.data;
  },

  // Get debug information
  async getDebugInfo(id: number): Promise<DocumentDebugInfo> {
    const response = await api.get<DocumentDebugInfo>(`/api/documents/${id}/debug`);
    return response.data;
  },

  // Reprocess document
  async reprocessDocument(id: number, useOcr: boolean = true): Promise<{ message: string; extracted_text_length: number; word_count?: number }> {
    const response = await api.post(`/api/documents/${id}/reprocess`, null, {
      params: { use_ocr: useOcr },
    });
    return response.data;
  },
};

export const statsAPI = {
  // Get statistics
  async getStats(): Promise<Stats> {
    const response = await api.get<Stats>('/api/stats');
    return response.data;
  },
};

export default api;

