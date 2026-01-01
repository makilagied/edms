'use client';

import { useState, useRef } from 'react';
import { documentAPI } from '@/lib/api';
import { formatFileSize, extractErrorMessage } from '@/lib/utils';
import { useRouter } from 'next/navigation';

export default function UploadPage() {
  const router = useRouter();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFileSelect = (files: FileList | null) => {
    if (files) {
      setSelectedFiles(Array.from(files));
      setStatus(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setStatus({ type: 'error', message: 'Please select files to upload' });
      return;
    }

    setUploading(true);
    setStatus(null);

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const file of selectedFiles) {
        try {
          await documentAPI.uploadDocument(file, description || undefined, tags || undefined);
          successCount++;
        } catch (error: any) {
          console.error(`Error uploading ${file.name}:`, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        setStatus({ type: 'success', message: `Successfully uploaded ${successCount} file(s)!` });
        setTimeout(() => {
          router.push('/documents');
        }, 1500);
      }

      if (errorCount > 0) {
        setStatus({ type: 'error', message: `Failed to upload ${errorCount} file(s)` });
      }
    } catch (error: any) {
      const errorMsg = extractErrorMessage(error) || 'Error uploading files';
      setStatus({ type: 'error', message: errorMsg });
    } finally {
      setUploading(false);
    }
  };

  const clearForm = () => {
    setSelectedFiles([]);
    setDescription('');
    setTags('');
    setStatus(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Upload Documents</h1>
        <p>Upload and manage your documents</p>
      </div>

      <div className="upload-container">
        <div className="upload-card">
          <div
            className={`upload-area ${dragOver ? 'dragover' : ''}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="upload-icon">📤</div>
            <h3>Drag & Drop Files Here</h3>
            <p>or click to browse</p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => handleFileSelect(e.target.files)}
            />
            <button className="btn btn-primary" onClick={(e) => e.stopPropagation()}>
              Choose Files
            </button>
            {selectedFiles.length > 0 && (
              <div className="selected-files">
                <div className="success">
                  <strong>{selectedFiles.length} file(s) selected:</strong>
                  <br />
                  {selectedFiles.map((file, idx) => (
                    <div key={idx}>
                      • {file.name} ({formatFileSize(file.size)})
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="upload-form">
            <div className="form-group">
              <label htmlFor="description">Description (optional)</label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a description for your documents..."
              />
            </div>
            <div className="form-group">
              <label htmlFor="tags">Tags (optional, comma-separated)</label>
              <input
                type="text"
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g., invoice, contract, report"
              />
            </div>
            <div className="form-actions">
              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={selectedFiles.length === 0 || uploading}
              >
                {uploading ? 'Uploading...' : 'Upload Files'}
              </button>
              <button className="btn btn-secondary" onClick={clearForm}>
                Clear
              </button>
            </div>
            {status && (
              <div className={status.type === 'success' ? 'success' : 'error'}>
                {status.message}
              </div>
            )}
          </div>
        </div>

        <div className="upload-info-card">
          <h3>Supported File Types</h3>
          <div className="file-types">
            <div className="file-type-group">
              <strong>Documents:</strong>
              <div>
                <span className="file-type-badge">PDF</span>
                <span className="file-type-badge">DOC</span>
                <span className="file-type-badge">DOCX</span>
                <span className="file-type-badge">TXT</span>
                <span className="file-type-badge">RTF</span>
              </div>
            </div>
            <div className="file-type-group">
              <strong>Images:</strong>
              <div>
                <span className="file-type-badge">JPG</span>
                <span className="file-type-badge">PNG</span>
                <span className="file-type-badge">GIF</span>
                <span className="file-type-badge">BMP</span>
              </div>
            </div>
            <div className="file-type-group">
              <strong>Spreadsheets:</strong>
              <div>
                <span className="file-type-badge">XLS</span>
                <span className="file-type-badge">XLSX</span>
                <span className="file-type-badge">CSV</span>
              </div>
            </div>
            <div className="file-type-group">
              <strong>Other:</strong>
              <div>
                <span className="file-type-badge">ZIP</span>
                <span className="file-type-badge">RAR</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .page-header {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
          margin-bottom: 2rem;
        }

        .upload-container {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 2rem;
        }

        .upload-card {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
        }

        .upload-area {
          border: 3px dashed var(--primary-color);
          border-radius: 10px;
          padding: 3rem;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s;
          background: #f8f9ff;
          margin-bottom: 2rem;
        }

        .upload-area:hover,
        .upload-area.dragover {
          background: #f0f2ff;
          border-color: var(--secondary-color);
          transform: scale(1.02);
        }

        .upload-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
        }

        .selected-files {
          margin-top: 1rem;
          text-align: left;
        }

        .upload-form {
          margin-top: 2rem;
        }

        .form-actions {
          display: flex;
          gap: 1rem;
          margin-top: 1.5rem;
        }

        .upload-info-card {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
          height: fit-content;
        }

        .file-types {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .file-type-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .file-type-badge {
          display: inline-block;
          background: var(--light);
          color: var(--dark);
          padding: 0.25rem 0.75rem;
          border-radius: 5px;
          font-size: 0.875rem;
          margin-right: 0.5rem;
          margin-bottom: 0.25rem;
        }

        @media (max-width: 768px) {
          .upload-container {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}

