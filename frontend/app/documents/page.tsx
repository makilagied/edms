'use client';

import { useEffect, useState } from 'react';
import { documentAPI } from '@/lib/api';
import { formatFileSize, formatDate, getFileIcon, truncateText, extractErrorMessage } from '@/lib/utils';
import type { Document, DocumentDebugInfo } from '@/types';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('');
  const [debugInfo, setDebugInfo] = useState<DocumentDebugInfo | null>(null);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const [loadingDebug, setLoadingDebug] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    filterDocuments();
  }, [documents, searchTerm, filterType]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      setError(null);
      // Backend has a max limit of 100 per request
      // Fetch all documents in batches
      let allDocs: Document[] = [];
      let skip = 0;
      const limit = 100;
      let hasMore = true;

      while (hasMore) {
        const batch = await documentAPI.getDocuments(skip, limit);
        allDocs = [...allDocs, ...batch];
        
        // If we got less than the limit, we've reached the end
        if (batch.length < limit) {
          hasMore = false;
        } else {
          skip += limit;
        }
      }

      console.log('Loaded documents:', allDocs);
      setDocuments(allDocs);
      setFilteredDocuments(allDocs); // Initialize filtered documents
    } catch (error: any) {
      console.error('Error loading documents:', error);
      const errorMessage = extractErrorMessage(error) || 'Failed to load documents. Please check if the backend is running.';
      setError(errorMessage);
      setDocuments([]);
      setFilteredDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  const filterDocuments = () => {
    let filtered = [...documents];

    if (searchTerm) {
      filtered = filtered.filter(
        (doc) =>
          doc.original_filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doc.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doc.tags?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterType) {
      if (filterType === 'image/') {
        filtered = filtered.filter((doc) => doc.content_type.startsWith('image/'));
      } else {
        filtered = filtered.filter((doc) => doc.content_type === filterType);
      }
    }

    setFilteredDocuments(filtered);
  };

  const handlePreview = async (id: number) => {
    try {
      const preview = await documentAPI.getPreview(id);
      window.open(preview.url, '_blank');
    } catch (error) {
      alert('Error generating preview');
    }
  };

  const handleDownload = async (id: number, filename: string) => {
    try {
      const blob = await documentAPI.downloadDocument(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert('Error downloading document');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      await documentAPI.deleteDocument(id);
      loadDocuments();
    } catch (error) {
      alert('Error deleting document');
    }
  };

  const handleDebug = async (id: number) => {
    setLoadingDebug(true);
    setShowDebugModal(true);
    try {
      const info = await documentAPI.getDebugInfo(id);
      setDebugInfo(info);
    } catch (error: any) {
      alert('Error fetching debug information: ' + (error.message || 'Unknown error'));
      setShowDebugModal(false);
    } finally {
      setLoadingDebug(false);
    }
  };

  const handleReprocess = async (id: number, useOcr: boolean = true) => {
    if (!confirm('Reprocess this document? This may take a while for large files.')) return;
    
    try {
      setLoadingDebug(true);
      const result = await documentAPI.reprocessDocument(id, useOcr);
      alert(`Document reprocessed successfully! Extracted ${result.extracted_text_length} characters.`);
      // Reload debug info
      const info = await documentAPI.getDebugInfo(id);
      setDebugInfo(info);
      // Reload documents list
      loadDocuments();
    } catch (error: any) {
      alert('Error reprocessing document: ' + (error.message || 'Unknown error'));
    } finally {
      setLoadingDebug(false);
    }
  };

  if (loading) {
    return (
      <>
        <div className="page-header">
          <h1>Documents</h1>
          <p>Manage and organize your documents</p>
        </div>
        <div className="loading">Loading documents...</div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1>Documents</h1>
        <p>Manage and organize your documents</p>
      </div>

      {error && (
        <div className="error" style={{ marginBottom: '1rem' }}>
          <strong>Error:</strong> <span>{String(error)}</span>
          <br />
          <small>Make sure the backend is running at {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}</small>
        </div>
      )}

      <div className="documents-toolbar">
        <div className="toolbar-left">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Filter documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">All Types</option>
            <option value="application/pdf">PDF</option>
            <option value="image/">Images</option>
            <option value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">
              Word
            </option>
            <option value="application/vnd.ms-excel">Excel</option>
          </select>
        </div>
        <div className="toolbar-right">
          <button className="btn btn-secondary" onClick={loadDocuments}>
            <span>🔄</span> Refresh
          </button>
        </div>
      </div>

      <div className="documents-view-options">
        <button
          className={`view-btn ${view === 'grid' ? 'active' : ''}`}
          onClick={() => setView('grid')}
        >
          ⊞ Grid
        </button>
        <button
          className={`view-btn ${view === 'list' ? 'active' : ''}`}
          onClick={() => setView('list')}
        >
          ☰ List
        </button>
      </div>

      <div className={`documents-container ${view}-view`}>
        {!loading && documents.length === 0 && !error ? (
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <p>No documents found. Upload your first document!</p>
          </div>
        ) : filteredDocuments.length === 0 && documents.length > 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <p>No documents match your filters</p>
          </div>
        ) : filteredDocuments.length > 0 ? (
          filteredDocuments.map((doc) => (
            <div key={doc.id} className="document-card">
              <div className="document-header">
                <div className="document-title">
                  <span style={{ fontSize: '1.5rem', marginRight: '0.5rem' }}>
                    {getFileIcon(doc.content_type)}
                  </span>
                  {doc.original_filename}
                </div>
                {doc.description && (
                  <div className="document-description">
                    {truncateText(doc.description, 100)}
                  </div>
                )}
              </div>
              <div className="document-meta">
                <span>📄 {doc.content_type}</span>
                <span>📊 {formatFileSize(doc.file_size)}</span>
                <span>📅 {formatDate(doc.created_at)}</span>
              </div>
              {doc.tags && (
                <div style={{ marginTop: '0.5rem' }}>
                  {doc.tags.split(',').map((tag, idx) => (
                    <span key={idx} className="tag">
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              )}
              <div className="document-actions">
                <button
                  className="btn btn-success"
                  onClick={() => handlePreview(doc.id)}
                >
                  Preview
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => handleDownload(doc.id, doc.original_filename)}
                >
                  Download
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => handleDebug(doc.id)}
                  title="Debug Information"
                >
                  🔍 Debug
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDelete(doc.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : null}
      </div>

      {/* Debug Modal */}
      {showDebugModal && (
        <div className="debug-modal-overlay" onClick={() => setShowDebugModal(false)}>
          <div className="debug-modal" onClick={(e) => e.stopPropagation()}>
            <div className="debug-modal-header">
              <h2>Document Debug Information</h2>
              <button className="debug-modal-close" onClick={() => setShowDebugModal(false)}>
                ×
              </button>
            </div>
            <div className="debug-modal-content">
              {loadingDebug ? (
                <div className="loading">Loading debug information...</div>
              ) : debugInfo ? (
                <div className="debug-info">
                  <div className="debug-section">
                    <h3>Basic Information</h3>
                    <div className="debug-grid">
                      <div className="debug-item">
                        <strong>ID:</strong> {debugInfo.id}
                      </div>
                      <div className="debug-item">
                        <strong>Filename:</strong> {debugInfo.filename}
                      </div>
                      <div className="debug-item">
                        <strong>Content Type:</strong> {debugInfo.content_type}
                      </div>
                      <div className="debug-item">
                        <strong>Processed:</strong> {debugInfo.processed ? 'Yes' : 'No'}
                      </div>
                      <div className="debug-item">
                        <strong>Processing Status:</strong>{' '}
                        <span className={`status-badge status-${debugInfo.processing_status || 'unknown'}`}>
                          {debugInfo.processing_status || 'unknown'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="debug-section">
                    <h3>Text Extraction</h3>
                    <div className="debug-grid">
                      <div className="debug-item">
                        <strong>Has Extracted Text:</strong>{' '}
                        <span className={debugInfo.has_extracted_text ? 'text-success' : 'text-error'}>
                          {debugInfo.has_extracted_text ? 'Yes' : 'No'}
                        </span>
                      </div>
                      <div className="debug-item">
                        <strong>Extracted Text Length:</strong> {debugInfo.extracted_text_length.toLocaleString()} characters
                      </div>
                      <div className="debug-item">
                        <strong>Has Searchable Text:</strong>{' '}
                        <span className={debugInfo.has_searchable_text ? 'text-success' : 'text-error'}>
                          {debugInfo.has_searchable_text ? 'Yes' : 'No'}
                        </span>
                      </div>
                      <div className="debug-item">
                        <strong>Searchable Text Length:</strong> {debugInfo.searchable_text_length.toLocaleString()} characters
                      </div>
                      <div className="debug-item">
                        <strong>Word Count:</strong> {debugInfo.word_count?.toLocaleString() || 'N/A'}
                      </div>
                      <div className="debug-item">
                        <strong>Character Count:</strong> {debugInfo.character_count?.toLocaleString() || 'N/A'}
                      </div>
                    </div>
                  </div>

                  {debugInfo.extracted_text_preview && (
                    <div className="debug-section">
                      <h3>Extracted Text Preview (first 500 chars)</h3>
                      <div className="debug-text-preview">
                        {debugInfo.extracted_text_preview}
                        {debugInfo.extracted_text_length > 500 && '...'}
                      </div>
                    </div>
                  )}

                  {debugInfo.searchable_text_preview && (
                    <div className="debug-section">
                      <h3>Searchable Text Preview (first 500 chars)</h3>
                      <div className="debug-text-preview">
                        {debugInfo.searchable_text_preview}
                        {debugInfo.searchable_text_length > 500 && '...'}
                      </div>
                    </div>
                  )}

                  {debugInfo.processing_error && (
                    <div className="debug-section">
                      <h3>Processing Error</h3>
                      <div className="debug-error">
                        {debugInfo.processing_error}
                      </div>
                    </div>
                  )}

                  {debugInfo.metadata && (
                    <div className="debug-section">
                      <h3>Metadata</h3>
                      <pre className="debug-json">
                        {JSON.stringify(debugInfo.metadata, null, 2)}
                      </pre>
                    </div>
                  )}

                  <div className="debug-section">
                    <h3>Actions</h3>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-primary"
                        onClick={() => handleReprocess(debugInfo.id, true)}
                        disabled={loadingDebug}
                      >
                        🔄 Reprocess with OCR
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleReprocess(debugInfo.id, false)}
                        disabled={loadingDebug}
                      >
                        🔄 Reprocess without OCR
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={async () => {
                          const info = await documentAPI.getDebugInfo(debugInfo.id);
                          setDebugInfo(info);
                        }}
                        disabled={loadingDebug}
                      >
                        🔃 Refresh Info
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="error">No debug information available</div>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .page-header {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
          margin-bottom: 2rem;
        }

        .documents-toolbar {
          background: var(--white);
          padding: 1.5rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
          margin-bottom: 1.5rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .toolbar-left {
          display: flex;
          gap: 1rem;
          flex: 1;
        }

        .search-box {
          position: relative;
          flex: 1;
          max-width: 400px;
        }

        .search-icon {
          position: absolute;
          left: 1rem;
          top: 50%;
          transform: translateY(-50%);
          color: var(--gray);
        }

        .search-box input {
          width: 100%;
          padding: 0.75rem 1rem 0.75rem 2.5rem;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 1rem;
        }

        .toolbar-right {
          display: flex;
          gap: 1rem;
        }

        select {
          padding: 0.75rem;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 1rem;
        }

        .documents-view-options {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
          justify-content: flex-end;
        }

        .view-btn {
          padding: 0.5rem 1rem;
          border: 1px solid #ddd;
          background: var(--white);
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s;
        }

        .view-btn.active {
          background: var(--primary-color);
          color: var(--white);
          border-color: var(--primary-color);
        }

        .documents-container {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
        }

        .documents-container.grid-view {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 1.5rem;
        }

        .documents-container.list-view {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .document-card {
          border: 1px solid #e0e0e0;
          border-radius: 10px;
          padding: 1.5rem;
          transition: all 0.3s;
          background: var(--white);
        }

        .document-card:hover {
          box-shadow: var(--shadow-lg);
          transform: translateY(-3px);
          border-color: var(--primary-color);
        }

        .document-header {
          margin-bottom: 1rem;
        }

        .document-title {
          font-weight: 600;
          color: var(--dark);
          font-size: 1.1rem;
          margin-bottom: 0.5rem;
        }

        .document-description {
          color: var(--gray);
          font-size: 0.9rem;
          margin-top: 0.5rem;
        }

        .document-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 1rem;
          font-size: 0.875rem;
          color: var(--gray);
          margin-bottom: 1rem;
        }

        .document-actions {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        @media (max-width: 768px) {
          .documents-container.grid-view {
            grid-template-columns: 1fr;
          }

          .documents-toolbar {
            flex-direction: column;
            align-items: stretch;
          }

          .toolbar-left {
            flex-direction: column;
          }
        }

        /* Debug Modal */
        .debug-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
          padding: 2rem;
        }

        .debug-modal {
          background: var(--white);
          border-radius: 10px;
          max-width: 900px;
          width: 100%;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-lg);
        }

        .debug-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1.5rem 2rem;
          border-bottom: 1px solid #eee;
        }

        .debug-modal-header h2 {
          margin: 0;
          color: var(--dark);
        }

        .debug-modal-close {
          background: none;
          border: none;
          font-size: 2rem;
          cursor: pointer;
          color: var(--gray);
          padding: 0;
          width: 2rem;
          height: 2rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: all 0.3s;
        }

        .debug-modal-close:hover {
          background: var(--light);
          color: var(--dark);
        }

        .debug-modal-content {
          padding: 2rem;
          overflow-y: auto;
          flex: 1;
        }

        .debug-info {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .debug-section {
          border: 1px solid #eee;
          border-radius: 8px;
          padding: 1.5rem;
        }

        .debug-section h3 {
          margin: 0 0 1rem 0;
          color: var(--primary-color);
          font-size: 1.2rem;
        }

        .debug-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1rem;
        }

        .debug-item {
          padding: 0.75rem;
          background: var(--light);
          border-radius: 5px;
        }

        .debug-item strong {
          color: var(--dark);
          margin-right: 0.5rem;
        }

        .debug-text-preview {
          background: var(--light);
          padding: 1rem;
          border-radius: 5px;
          max-height: 200px;
          overflow-y: auto;
          font-family: monospace;
          font-size: 0.9rem;
          white-space: pre-wrap;
          word-wrap: break-word;
        }

        .debug-error {
          background: #fee;
          color: var(--danger-color);
          padding: 1rem;
          border-radius: 5px;
          border-left: 4px solid var(--danger-color);
        }

        .debug-json {
          background: var(--light);
          padding: 1rem;
          border-radius: 5px;
          overflow-x: auto;
          font-size: 0.85rem;
          max-height: 300px;
          overflow-y: auto;
        }

        .status-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 5px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .status-completed {
          background: #efe;
          color: var(--success-color);
        }

        .status-processing {
          background: #eef;
          color: var(--info-color);
        }

        .status-failed {
          background: #fee;
          color: var(--danger-color);
        }

        .status-pending {
          background: #ffe;
          color: var(--warning-color);
        }

        .text-success {
          color: var(--success-color);
          font-weight: 600;
        }

        .text-error {
          color: var(--danger-color);
          font-weight: 600;
        }

        @media (max-width: 768px) {
          .debug-modal {
            max-width: 100%;
            margin: 1rem;
          }

          .debug-modal-header,
          .debug-modal-content {
            padding: 1rem;
          }

          .debug-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}

