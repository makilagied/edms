'use client';

import { useEffect, useState } from 'react';
import { statsAPI, documentAPI } from '@/lib/api';
import { formatFileSize, formatDate, getFileIcon, truncateText, extractErrorMessage } from '@/lib/utils';
import type { Stats, Document, DocumentDebugInfo } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/modal';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  RefreshCw,
  Grid3x3,
  List,
  Eye,
  Download,
  Trash2,
  Bug,
  RotateCw,
  FileText,
  FolderOpen,
  AlertCircle,
  Home,
  BarChart3,
  HardDrive,
  FileType,
  CheckCircle,
} from 'lucide-react';

type ViewMode = 'dashboard' | 'documents' | 'search';

export default function DocumentsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('dashboard');
  const [stats, setStats] = useState<Stats | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<Document[]>([]);
  const [recentDocuments, setRecentDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTags, setSearchTags] = useState('');
  const [searchContentType, setSearchContentType] = useState('all');
  const [searchResults, setSearchResults] = useState<Document[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  
  // Debug modal state
  const [debugInfo, setDebugInfo] = useState<DocumentDebugInfo | null>(null);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const [loadingDebug, setLoadingDebug] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [previewingId, setPreviewingId] = useState<number | null>(null);

  useEffect(() => {
    if (viewMode === 'dashboard' || viewMode === 'documents') {
    loadData();
    }
  }, [viewMode]);

  useEffect(() => {
    if (viewMode === 'documents') {
      filterDocuments();
    }
  }, [documents, searchTerm, filterType, viewMode]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [statsData, recentDocs] = await Promise.all([
        statsAPI.getStats(),
        documentAPI.getDocuments(0, 5),
      ]);
      
      setStats(statsData);
      setRecentDocuments(recentDocs);
      
      if (viewMode === 'documents') {
        let allDocs: Document[] = [];
        let skip = 0;
        const limit = 100;
        let hasMore = true;

        while (hasMore) {
          const batch = await documentAPI.getDocuments(skip, limit);
          allDocs = [...allDocs, ...batch];
          if (batch.length < limit) {
            hasMore = false;
          } else {
            skip += limit;
          }
        }
        setDocuments(allDocs);
        setFilteredDocuments(allDocs);
      }
    } catch (error: any) {
      console.error('Error loading data:', error);
      const errorMessage =
        extractErrorMessage(error) ||
        'Failed to load data. Please check if the backend is running.';
      setError(errorMessage);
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

    if (filterType && filterType !== 'all') {
      if (filterType === 'image/') {
        filtered = filtered.filter((doc) => doc.content_type.startsWith('image/'));
      } else {
        filtered = filtered.filter((doc) => doc.content_type === filterType);
      }
    }

    setFilteredDocuments(filtered);
  };

  const performSearch = async () => {
    if (!searchQuery && !searchTags && (!searchContentType || searchContentType === 'all')) {
      alert('Please enter search criteria');
      return;
    }

    setSearchLoading(true);
    setSearched(true);

    try {
      const documents = await documentAPI.searchDocuments({
        query: searchQuery || undefined,
        tags: searchTags || undefined,
        content_type: searchContentType && searchContentType !== 'all' ? searchContentType : undefined,
        limit: 100,
      });
      setSearchResults(documents);
    } catch (error) {
      console.error('Error searching:', error);
      alert('Error searching documents');
    } finally {
      setSearchLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchTags('');
    setSearchContentType('all');
    setSearchResults([]);
    setSearched(false);
  };

  const handlePreview = async (id: number) => {
    if (previewingId === id) return;
    setPreviewingId(id);
    try {
      const preview = await documentAPI.getPreview(id);
      if (preview?.url) {
        const newWindow = window.open(preview.url, '_blank');
        if (!newWindow) {
          alert('Please allow popups to preview documents');
        }
      } else {
        alert('Preview URL not available');
      }
    } catch (error: any) {
      console.error('Preview error:', error);
      const errorMessage = 
        error?.response?.data?.detail || 
        error?.message || 
        error?.code === 'ERR_NETWORK' 
          ? 'Cannot connect to backend. Please make sure the backend is running.'
          : 'Error generating preview';
      alert(`Error generating preview: ${errorMessage}`);
    } finally {
      setPreviewingId(null);
    }
  };

  const handleDownload = async (id: number, filename: string) => {
    if (downloadingId === id) return;
    setDownloadingId(id);
    try {
      const blob = await documentAPI.downloadDocument(id);
      if (!blob || blob.size === 0) {
        alert('Download failed: Empty file received');
        return;
      }
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
    } catch (error: any) {
      console.error('Download error:', error);
      const errorMessage = 
        error?.response?.data?.detail || 
        error?.message || 
        error?.code === 'ERR_NETWORK' 
          ? 'Cannot connect to backend. Please make sure the backend is running.'
          : 'Error downloading document';
      alert(`Error downloading document: ${errorMessage}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      await documentAPI.deleteDocument(id);
      loadData();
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
      const info = await documentAPI.getDebugInfo(id);
      setDebugInfo(info);
      loadData();
    } catch (error: any) {
      alert('Error reprocessing document: ' + (error.message || 'Unknown error'));
    } finally {
      setLoadingDebug(false);
    }
  };

  const renderDocumentCard = (doc: Document) => (
    <Card key={doc.id} className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start gap-3 mb-4">
          <span className="text-3xl">{getFileIcon(doc.content_type)}</span>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold truncate">{doc.original_filename}</h3>
            {doc.description && (
              <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                {truncateText(doc.description, 100)}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-gray-500 mb-4">
          <span className="flex items-center gap-1">
            <FileText className="h-3 w-3" />
            {doc.content_type.split('/')[1] || doc.content_type}
          </span>
          <span>•</span>
          <span>{formatFileSize(doc.file_size)}</span>
          <span>•</span>
          <span>{formatDate(doc.created_at)}</span>
        </div>
        {doc.tags && (
          <div className="flex flex-wrap gap-2 mb-4">
            {doc.tags.split(',').map((tag, idx) => (
              <Badge key={idx} variant="secondary">
                {tag.trim()}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="success"
            size="sm"
            onClick={() => handlePreview(doc.id)}
            disabled={previewingId === doc.id}
          >
            <Eye className="h-4 w-4 mr-1" />
            {previewingId === doc.id ? 'Loading...' : 'Preview'}
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => handleDownload(doc.id, doc.original_filename)}
            disabled={downloadingId === doc.id}
          >
            <Download className="h-4 w-4 mr-1" />
            {downloadingId === doc.id ? 'Downloading...' : 'Download'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDebug(doc.id)}
            title="Debug Information"
          >
            <Bug className="h-4 w-4 mr-1" />
            Debug
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => handleDelete(doc.id)}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header with View Tabs */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-3xl">Document Management</CardTitle>
              <CardDescription>Manage, search, and organize your documents</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'dashboard' ? 'default' : 'outline'}
                onClick={() => setViewMode('dashboard')}
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              <Button
                variant={viewMode === 'documents' ? 'default' : 'outline'}
                onClick={() => setViewMode('documents')}
              >
                <FolderOpen className="h-4 w-4 mr-2" />
                Documents
              </Button>
              <Button
                variant={viewMode === 'search' ? 'default' : 'outline'}
                onClick={() => setViewMode('search')}
              >
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Dashboard View */}
      {viewMode === 'dashboard' && (
        <>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-16 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <FileText className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-primary">{stats?.total_documents || 0}</p>
                      <p className="text-sm text-gray-600">Total Documents</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <HardDrive className="h-8 w-8 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-purple-600">{formatFileSize(stats?.total_size || 0)}</p>
                      <p className="text-sm text-gray-600">Total Size</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <FileType className="h-8 w-8 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-600">{Object.keys(stats?.content_types || {}).length}</p>
                      <p className="text-sm text-gray-600">File Types</p>
        </div>
                  </CardContent>
                </Card>
                <Card className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="p-3 bg-green-100 rounded-lg">
                      <CheckCircle className="h-8 w-8 text-green-600" />
      </div>
                    <div>
                      <p className="text-2xl font-bold text-green-600">{stats?.total_documents || 0}</p>
                      <p className="text-sm text-gray-600">Processed</p>
          </div>
                  </CardContent>
                </Card>
        </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Documents</CardTitle>
                  </CardHeader>
                  <CardContent>
            {recentDocuments.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No documents yet. Upload your first document!</p>
              </div>
            ) : (
                      <div className="space-y-3">
                        {recentDocuments.map((doc) => (
                          <div
                  key={doc.id}
                            className="p-3 rounded-lg border hover:bg-gray-50 transition-colors cursor-pointer"
                            onClick={() => {
                              setViewMode('documents');
                              setSearchTerm(doc.original_filename);
                            }}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold truncate">{doc.original_filename}</p>
                                <p className="text-sm text-gray-500">
                                  {formatFileSize(doc.file_size)} • {formatDate(doc.created_at)}
                                </p>
                              </div>
                              <span className="text-2xl flex-shrink-0">{getFileIcon(doc.content_type)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

      {stats && Object.keys(stats.content_types).length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Storage by Type</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
            {Object.entries(stats.content_types).map(([type, count]) => {
                          const percentage = (count / stats.total_documents) * 100;
              return (
                            <div key={type} className="space-y-2">
                              <div className="flex justify-between items-center">
                  <div>
                                  <p className="font-semibold">{type}</p>
                                  <p className="text-sm text-gray-500">{count} documents</p>
                                </div>
                                <span className="font-bold text-primary">{Math.round(percentage)}%</span>
                    </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                                  className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                                />
                  </div>
                </div>
              );
            })}
          </div>
                    </CardContent>
                  </Card>
                )}
        </div>
            </>
          )}
        </>
      )}

      {/* Documents View */}
      {viewMode === 'documents' && (
        <>
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <div className="flex flex-1 gap-3 w-full md:w-auto">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      type="text"
                      placeholder="Filter documents..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="application/pdf">PDF</SelectItem>
                      <SelectItem value="image/">Images</SelectItem>
                      <SelectItem value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">
                        Word
                      </SelectItem>
                      <SelectItem value="application/vnd.ms-excel">Excel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="icon" onClick={() => setView('grid')}>
                    <Grid3x3 className={`h-4 w-4 ${view === 'grid' ? 'text-primary' : ''}`} />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => setView('list')}>
                    <List className={`h-4 w-4 ${view === 'list' ? 'text-primary' : ''}`} />
                  </Button>
                  <Button variant="outline" onClick={loadData}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredDocuments.length === 0 && documents.length === 0 && !error ? (
            <Card>
              <CardContent className="p-12 text-center">
                <FolderOpen className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-500">No documents found. Upload your first document!</p>
              </CardContent>
            </Card>
          ) : filteredDocuments.length === 0 && documents.length > 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Search className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-500">No documents match your filters</p>
              </CardContent>
            </Card>
          ) : (
            <div
              className={
                view === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-4'
              }
            >
              {filteredDocuments.map(renderDocumentCard)}
            </div>
          )}
        </>
      )}

      {/* Search View */}
      {viewMode === 'search' && (
        <>
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search by filename, description, or content..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && performSearch()}
                  className="pl-10 pr-24"
                />
                <Button
                  className="absolute right-2 top-1/2 transform -translate-y-1/2"
                  onClick={performSearch}
                >
                  Search
                </Button>
              </div>

              <div className="border-t pt-6 space-y-4">
                <h3 className="font-semibold">Advanced Filters</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="search-tags" className="block text-sm font-medium mb-2">
                      Tags
                    </label>
                    <Input
                      type="text"
                      id="search-tags"
                      placeholder="comma-separated tags"
                      value={searchTags}
                      onChange={(e) => setSearchTags(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="search-content-type" className="block text-sm font-medium mb-2">
                      Content Type
                    </label>
                    <Select value={searchContentType} onValueChange={setSearchContentType}>
                      <SelectTrigger id="search-content-type">
                        <SelectValue placeholder="All Types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="application/pdf">PDF</SelectItem>
                        <SelectItem value="application/msword">Word (DOC)</SelectItem>
                        <SelectItem value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">
                          Word (DOCX)
                        </SelectItem>
                        <SelectItem value="image/jpeg">JPEG Image</SelectItem>
                        <SelectItem value="image/png">PNG Image</SelectItem>
                        <SelectItem value="application/vnd.ms-excel">Excel (XLS)</SelectItem>
                        <SelectItem value="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">
                          Excel (XLSX)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button variant="outline" onClick={clearSearch}>
                  Clear Filters
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              {searchLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <Card key={i}>
                      <CardContent className="p-6 space-y-4">
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : searched && searchResults.length === 0 ? (
                <div className="text-center py-12">
                  <Search className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-500">No documents found matching your criteria</p>
                </div>
              ) : !searched ? (
                <div className="text-center py-12">
                  <Search className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-500">Enter search criteria to find documents</p>
                </div>
              ) : (
                <>
                  <div className="mb-6 text-gray-600">
                    Found <strong>{searchResults.length}</strong> document(s)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {searchResults.map(renderDocumentCard)}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Debug Modal */}
      <Dialog open={showDebugModal} onOpenChange={setShowDebugModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Document Debug Information</DialogTitle>
            <DialogDescription>Detailed information about document processing</DialogDescription>
          </DialogHeader>
          {loadingDebug ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : debugInfo ? (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div><strong>ID:</strong> {debugInfo.id}</div>
                  <div><strong>Filename:</strong> {debugInfo.filename}</div>
                  <div><strong>Content Type:</strong> {debugInfo.content_type}</div>
                  <div><strong>Processed:</strong> {debugInfo.processed ? 'Yes' : 'No'}</div>
                  <div className="col-span-2">
                    <strong>Processing Status:</strong>{' '}
                    <Badge
                      variant={
                        debugInfo.processing_status === 'completed'
                          ? 'default'
                          : debugInfo.processing_status === 'failed'
                          ? 'destructive'
                          : 'secondary'
                      }
                    >
                      {debugInfo.processing_status || 'unknown'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Text Extraction</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div>
                    <strong>Has Extracted Text:</strong>{' '}
                    <Badge variant={debugInfo.has_extracted_text ? 'default' : 'destructive'}>
                      {debugInfo.has_extracted_text ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  <div>
                    <strong>Extracted Text Length:</strong>{' '}
                    {debugInfo.extracted_text_length.toLocaleString()} characters
                  </div>
                  <div>
                    <strong>Has Searchable Text:</strong>{' '}
                    <Badge variant={debugInfo.has_searchable_text ? 'default' : 'destructive'}>
                      {debugInfo.has_searchable_text ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  <div>
                    <strong>Searchable Text Length:</strong>{' '}
                    {debugInfo.searchable_text_length.toLocaleString()} characters
                  </div>
                  <div>
                    <strong>Word Count:</strong> {debugInfo.word_count?.toLocaleString() || 'N/A'}
                  </div>
                  <div>
                    <strong>Character Count:</strong> {debugInfo.character_count?.toLocaleString() || 'N/A'}
                  </div>
                </CardContent>
              </Card>

              {debugInfo.extracted_text_preview && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Extracted Text Preview (first 500 chars)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-auto max-h-48">
                      {debugInfo.extracted_text_preview}
                      {debugInfo.extracted_text_length > 500 && '...'}
                    </pre>
                  </CardContent>
                </Card>
              )}

              {debugInfo.searchable_text_preview && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Searchable Text Preview (first 500 chars)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-auto max-h-48">
                      {debugInfo.searchable_text_preview}
                      {debugInfo.searchable_text_length > 500 && '...'}
                    </pre>
                  </CardContent>
                </Card>
              )}

              {debugInfo.processing_error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Processing Error:</strong> {debugInfo.processing_error}
                  </AlertDescription>
                </Alert>
              )}

              {debugInfo.metadata && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Metadata</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-auto max-h-64">
                      {JSON.stringify(debugInfo.metadata, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              )}

              <div className="flex gap-3 flex-wrap">
                <Button
                  onClick={() => handleReprocess(debugInfo.id, true)}
                  disabled={loadingDebug}
                >
                  <RotateCw className="h-4 w-4 mr-2" />
                  Reprocess with OCR
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleReprocess(debugInfo.id, false)}
                  disabled={loadingDebug}
                >
                  <RotateCw className="h-4 w-4 mr-2" />
                  Reprocess without OCR
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    const info = await documentAPI.getDebugInfo(debugInfo.id);
                    setDebugInfo(info);
                  }}
                  disabled={loadingDebug}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Info
                </Button>
              </div>
            </div>
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>No debug information available</AlertDescription>
            </Alert>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
