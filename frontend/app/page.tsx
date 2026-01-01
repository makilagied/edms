'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { statsAPI, documentAPI } from '@/lib/api';
import { formatFileSize, formatDate, getFileIcon } from '@/lib/utils';
import type { Stats, Document } from '@/types';

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentDocuments, setRecentDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, documents] = await Promise.all([
        statsAPI.getStats(),
        documentAPI.getDocuments(0, 5), // Limit of 5 for recent documents is fine
      ]);
      setStats(statsData);
      setRecentDocuments(documents);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Overview of your document management system</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📄</div>
          <div className="stat-content">
            <h3>{stats?.total_documents || 0}</h3>
            <p>Total Documents</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💾</div>
          <div className="stat-content">
            <h3>{formatFileSize(stats?.total_size || 0)}</h3>
            <p>Total Size</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>{Object.keys(stats?.content_types || {}).length}</h3>
            <p>File Types</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>{stats?.total_documents || 0}</h3>
            <p>Processed</p>
          </div>
        </div>
      </div>

      <div className="content-grid">
        <div className="content-card">
          <h2>Quick Actions</h2>
          <div className="quick-actions">
            <Link href="/upload" className="action-btn">
              <span className="action-icon">📤</span>
              <span>Upload Document</span>
            </Link>
            <Link href="/search" className="action-btn">
              <span className="action-icon">🔍</span>
              <span>Search Documents</span>
            </Link>
            <Link href="/documents" className="action-btn">
              <span className="action-icon">📁</span>
              <span>View All Documents</span>
            </Link>
          </div>
        </div>

        <div className="content-card">
          <h2>Recent Documents</h2>
          <div className="recent-docs-list">
            {recentDocuments.length === 0 ? (
              <div className="empty-state">
                <p>No documents yet. Upload your first document!</p>
              </div>
            ) : (
              recentDocuments.map((doc) => (
                <Link
                  key={doc.id}
                  href="/documents"
                  className="recent-doc-item"
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <strong>{doc.original_filename}</strong>
                      <div
                        style={{
                          fontSize: '0.875rem',
                          color: '#666',
                          marginTop: '0.25rem',
                        }}
                      >
                        {formatFileSize(doc.file_size)} •{' '}
                        {formatDate(doc.created_at)}
                      </div>
                    </div>
                    <span style={{ fontSize: '1.5rem' }}>
                      {getFileIcon(doc.content_type)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {stats && Object.keys(stats.content_types).length > 0 && (
        <div className="content-card full-width">
          <h2>Storage by Type</h2>
          <div className="storage-chart">
            {Object.entries(stats.content_types).map(([type, count]) => {
              const percentage =
                (count / stats.total_documents) * 100;
              return (
                <div key={type} className="storage-item">
                  <div>
                    <strong>{type}</strong>
                    <div
                      style={{
                        fontSize: '0.875rem',
                        color: '#666',
                      }}
                    >
                      {count} documents
                    </div>
                    <div
                      className="storage-bar"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                  <div
                    style={{
                      fontWeight: 'bold',
                      color: '#667eea',
                    }}
                  >
                    {Math.round(percentage)}%
                  </div>
                </div>
              );
            })}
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

        .page-header h1 {
          color: var(--dark);
          margin-bottom: 0.5rem;
        }

        .page-header p {
          color: var(--gray);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .stat-card {
          background: var(--white);
          padding: 1.5rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
          display: flex;
          align-items: center;
          gap: 1rem;
          transition: transform 0.3s, box-shadow 0.3s;
        }

        .stat-card:hover {
          transform: translateY(-5px);
          box-shadow: var(--shadow-lg);
        }

        .stat-icon {
          font-size: 3rem;
        }

        .stat-content h3 {
          font-size: 2rem;
          color: var(--primary-color);
          margin-bottom: 0.25rem;
        }

        .stat-content p {
          color: var(--gray);
          font-size: 0.9rem;
        }

        .content-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .content-card {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
        }

        .content-card.full-width {
          grid-column: 1 / -1;
        }

        .content-card h2 {
          color: var(--dark);
          margin-bottom: 1.5rem;
          font-size: 1.5rem;
        }

        .quick-actions {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .action-btn {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background: var(--light);
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s;
          text-align: left;
          font-size: 1rem;
          color: var(--dark);
          text-decoration: none;
        }

        .action-btn:hover {
          background: var(--primary-color);
          color: var(--white);
          transform: translateX(5px);
        }

        .action-icon {
          font-size: 1.5rem;
        }

        .recent-docs-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .recent-doc-item {
          padding: 1rem;
          background: var(--light);
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s;
          text-decoration: none;
          color: inherit;
        }

        .recent-doc-item:hover {
          background: #ddd;
          transform: translateX(5px);
        }

        .storage-chart {
          margin-top: 1rem;
        }

        .storage-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem;
          border-bottom: 1px solid #eee;
        }

        .storage-item:last-child {
          border-bottom: none;
        }

        .storage-bar {
          height: 8px;
          background: var(--primary-color);
          border-radius: 4px;
          margin-top: 0.5rem;
        }

        @media (max-width: 768px) {
          .content-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}

