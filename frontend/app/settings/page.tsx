'use client';

import { useEffect, useState } from 'react';
import { statsAPI } from '@/lib/api';
import { formatFileSize } from '@/lib/utils';
import type { Stats } from '@/types';

export default function SettingsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const statsData = await statsAPI.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading statistics...</div>;
  }

  if (!stats) {
    return <div className="error">Error loading statistics</div>;
  }

  const contentTypes = Object.entries(stats.content_types || {}).sort(
    (a, b) => b[1] - a[1]
  );

  // Group by main type
  const typeGroups: Record<string, number> = {};
  Object.entries(stats.content_types || {}).forEach(([type, count]) => {
    const mainType = type.split('/')[0];
    typeGroups[mainType] = (typeGroups[mainType] || 0) + count;
  });

  return (
    <>
      <div className="page-header">
        <h1>Settings & Statistics</h1>
        <p>System information and statistics</p>
      </div>

      <div className="settings-container">
        <div className="settings-card">
          <h2>System Statistics</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📄</div>
              <div className="stat-content">
                <h3>{stats.total_documents}</h3>
                <p>Total Documents</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">💾</div>
              <div className="stat-content">
                <h3>{formatFileSize(stats.total_size)}</h3>
                <p>Total Storage Used</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>{Object.keys(stats.content_types).length}</h3>
                <p>Different File Types</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📈</div>
              <div className="stat-content">
                <h3>{stats.total_size_mb.toFixed(2)} MB</h3>
                <p>Total Size (MB)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="settings-card">
          <h2>Storage Breakdown</h2>
          <div className="storage-breakdown">
            {contentTypes.map(([type, count]) => {
              const percentage = (count / stats.total_documents) * 100;
              return (
                <div key={type} className="storage-item">
                  <div style={{ flex: 1 }}>
                    <strong>{type}</strong>
                    <div
                      style={{
                        fontSize: '0.875rem',
                        color: '#666',
                        marginTop: '0.25rem',
                      }}
                    >
                      {count} document{count !== 1 ? 's' : ''}
                    </div>
                    <div
                      className="storage-bar"
                      style={{ width: `${percentage}%`, marginTop: '0.5rem' }}
                    ></div>
                  </div>
                  <div
                    style={{
                      fontWeight: 'bold',
                      color: '#667eea',
                      marginLeft: '1rem',
                    }}
                  >
                    {Math.round(percentage)}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="settings-card">
          <h2>Content Type Distribution</h2>
          <div className="content-type-distribution">
            {Object.entries(typeGroups)
              .sort((a, b) => b[1] - a[1])
              .map(([mainType, count]) => {
                const percentage = (count / stats.total_documents) * 100;
                return (
                  <div key={mainType} className="storage-item">
                    <div style={{ flex: 1 }}>
                      <strong>{mainType}</strong>
                      <div
                        style={{
                          fontSize: '0.875rem',
                          color: '#666',
                          marginTop: '0.25rem',
                        }}
                      >
                        {count} document{count !== 1 ? 's' : ''}
                      </div>
                      <div
                        className="storage-bar"
                        style={{
                          width: `${percentage}%`,
                          marginTop: '0.5rem',
                          background: '#764ba2',
                        }}
                      ></div>
                    </div>
                    <div
                      style={{
                        fontWeight: 'bold',
                        color: '#764ba2',
                        marginLeft: '1rem',
                      }}
                    >
                      {Math.round(percentage)}%
                    </div>
                  </div>
                );
              })}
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

        .settings-container {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
          gap: 2rem;
        }

        .settings-card {
          background: var(--white);
          padding: 2rem;
          border-radius: 10px;
          box-shadow: var(--shadow);
        }

        .settings-card h2 {
          margin-bottom: 1.5rem;
          color: var(--dark);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1.5rem;
          margin-top: 1rem;
        }

        .stat-card {
          background: var(--light);
          padding: 1.5rem;
          border-radius: 10px;
          display: flex;
          align-items: center;
          gap: 1rem;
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

        .storage-breakdown,
        .content-type-distribution {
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
        }

        @media (max-width: 768px) {
          .settings-container {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}

