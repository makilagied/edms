import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

export function formatDate(dateString: string): string {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getFileIcon(contentType: string): string {
  if (!contentType) return '📄';
  
  if (contentType.includes('pdf')) return '📕';
  if (contentType.includes('word') || contentType.includes('document')) return '📘';
  if (contentType.includes('excel') || contentType.includes('spreadsheet')) return '📗';
  if (contentType.includes('image')) return '🖼️';
  if (contentType.includes('text')) return '📝';
  if (contentType.includes('zip') || contentType.includes('archive')) return '📦';
  if (contentType.includes('powerpoint') || contentType.includes('presentation')) return '📊';
  
  return '📄';
}

export function truncateText(text: string, maxLength: number = 50): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export function showToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
  // This will be implemented with a toast library or custom component
  console.log(`[${type.toUpperCase()}] ${message}`);
}

/**
 * Extracts a user-friendly error message from various error formats
 * Handles FastAPI/Pydantic validation errors, axios errors, etc.
 */
export function extractErrorMessage(error: any): string {
  if (!error) return 'An unknown error occurred';
  
  // Handle axios response errors
  if (error?.response?.data) {
    const errorData = error.response.data;
    
    // Handle Pydantic validation errors (array format)
    if (errorData.detail) {
      if (Array.isArray(errorData.detail)) {
        return errorData.detail
          .map((err: any) => {
            if (typeof err === 'string') return err;
            const loc = Array.isArray(err.loc) ? err.loc.slice(1).join('.') : '';
            const msg = err.msg || 'Validation error';
            return loc ? `${loc}: ${msg}` : msg;
          })
          .join(', ');
      }
      // Handle string detail
      if (typeof errorData.detail === 'string') {
        return errorData.detail;
      }
    }
    
    // Handle other error formats
    if (typeof errorData === 'string') {
      return errorData;
    }
    
    if (errorData.message) {
      return errorData.message;
    }
  }
  
  // Handle Error objects
  if (error?.message) {
    return error.message;
  }
  
  // Handle string errors
  if (typeof error === 'string') {
    return error;
  }
  
  // Fallback
  return 'An unknown error occurred';
}

