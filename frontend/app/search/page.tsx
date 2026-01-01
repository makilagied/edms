'use client';

import { useState } from 'react';
import { documentAPI } from '@/lib/api';
import { formatFileSize, formatDate, getFileIcon } from '@/lib/utils';
import type { Document } from '@/types';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [tags, setTags] = useState('');
  const [contentType, setContentType] = useState('');
  const [results, setResults] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const performSearch = async () => {
    if (!query && !tags && !contentType) {
      alert('Please enter search criteria');
      return;
    }

    setLoading(true);
    setSearched(true);

    try {
      const documents = await documentAPI.searchDocuments({
        query: query || undefined,
        tags: tags || undefined,
        content_type: contentType || undefined,
        limit: 100,
      });
      setResults(documents);
    } catch (error) {
      console.error('Error searching:', error);
      alert('Error searching documents');
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setTags('');
    setContentType('');
    setResults([]);
    setSearched(false);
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
      performSearch();
    } catch (error) {
      alert('Error deleting document');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Search Documents</h1>
        <p>Find documents by content, tags, or metadata</p>
      </div>

      <div className="search-container">
        <div className="search-card">
          <div className="search-form">
            <div className="search-input-large">
              <span className="search-icon-large">🔍</span>
              <input
                type="text"
                placeholder="Search by filename, description, or content..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && performSearch()}
              />
              <button className="btn btn-primary" onClick={performSearch}>
                Search
              </button>
            </div>

            <div className="advanced-search">
              <h3>Advanced Filters</h3>
              <div className="filter-row">
                <div className="form-group">
                  <label htmlFor="search-tags">Tags</label>
                  <input
                    type="text"
                    id="search-tags"
                    placeholder="comma-separated tags"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="search-content-type">Content Type</label>
                  <select
                    id="search-content-type"
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value)}
                  >
                    <option value="">All Types</option>
                    <option value="application/pdf">PDF</option>
                    <option value="application/msword">Word (DOC)</option>
                    <option value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">
                      Word (DOCX)
                    </option>
                    <option value="image/jpeg">JPEG Image</option>
                    <option value="image/png">PNG Image</option>
                    <option value="application/vnd.ms-excel">Excel (XLS)</option>
                    <option value="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">
                      Excel (XLSX)
                    </option>
                  </select>
                </div>
              </div>
              <button className="btn btn-secondary" onClick={clearSearch}>
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        <div className="search-results">
          {loading ? (
            <div className="loading">Searching...</div>
          ) : searched && results.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔍</div>
              <p>No documents found matching your criteria</p>
            </div>
          ) : !searched ? (
            <div className="empty-state">
              <div className="empty-icon">🔍</div>
              <p>Enter search criteria to find documents</p>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '1.5rem', color: '#666' }}>
                Found <strong>{results.length}</strong> document(s)
              </div>
              <div className="documents-grid">
                {results.map((doc) => (
                  <div key={doc.id} className="document-card">
                    <div className="document-header">
                      <div className="document-title">
                        <span style={{ fontSize: '1.5rem', marginRight: '0.5rem' }}>
                          {getFileIcon(doc.content_type)}
                        </span>
                        {doc.original_filename}
                      </div>
                      {doc.description && (
                        <div className="document-description">{doc.description}</div>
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
                        className="btn btn-danger"
                        onClick={() => handleDelete(doc.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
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

        .search-container {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .search-card {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
        }

        .search-input-large {
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
          position: relative;
        }

        .search-input-large input {
          flex: 1;
          padding: 1rem 1rem 1rem 3.5rem;
          border: 2px solid #ddd;
          border-radius: 10px;
          font-size: 1.1rem;
        }

        .search-icon-large {
          position: absolute;
          left: 1rem;
          top: 50%;
          transform: translateY(-50%);
          font-size: 1.5rem;
          pointer-events: none;
          z-index: 2;
        }

        .advanced-search {
          border-top: 1px solid #eee;
          padding-top: 2rem;
        }

        .advanced-search h3 {
          margin-bottom: 1.5rem;
          color: var(--dark);
        }

        .filter-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
          margin-bottom: 1.5rem;
        }

        .search-results {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
          min-height: 400px;
        }

        .documents-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 1.5rem;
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
          .search-input-large {
            flex-direction: column;
          }
        }
      `}</style>
    </>
  );
}

