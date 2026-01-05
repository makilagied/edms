'use client';

import { useState, useRef, useEffect } from 'react';
import { documentAPI, statsAPI } from '@/lib/api';
import { formatFileSize, extractErrorMessage } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Upload as UploadIcon,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Settings,
  HardDrive,
  FileType,
  TrendingUp,
} from 'lucide-react';
import type { Stats } from '@/types';

type AdminView = 'upload' | 'settings';

export default function AdminPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<AdminView>('upload');
  
  // Upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  
  // Settings state
  const [stats, setStats] = useState<Stats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (viewMode === 'settings') {
      loadStats();
    }
  }, [viewMode]);

  const loadStats = async () => {
    try {
      setLoadingStats(true);
      const statsData = await statsAPI.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoadingStats(false);
    }
  };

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
          router.push('/');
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

  const removeFile = (index: number) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
  };

  const contentTypes = stats ? Object.entries(stats.content_types || {}).sort((a, b) => b[1] - a[1]) : [];
  const typeGroups: Record<string, number> = {};
  if (stats) {
    Object.entries(stats.content_types || {}).forEach(([type, count]) => {
      const mainType = type.split('/')[0];
      typeGroups[mainType] = (typeGroups[mainType] || 0) + count;
    });
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header with View Tabs */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-3xl">Admin Panel</CardTitle>
              <CardDescription>Upload documents and manage system settings</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'upload' ? 'default' : 'outline'}
                onClick={() => setViewMode('upload')}
              >
                <UploadIcon className="h-4 w-4 mr-2" />
                Upload
              </Button>
              <Button
                variant={viewMode === 'settings' ? 'default' : 'outline'}
                onClick={() => setViewMode('settings')}
              >
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Upload View */}
      {viewMode === 'upload' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6">
                <div
                  className={`border-2 border-dashed rounded-lg p-12 text-center transition-all cursor-pointer ${
                    dragOver
                      ? 'border-primary bg-primary/5 scale-[1.02]'
                      : 'border-gray-300 hover:border-primary hover:bg-gray-50'
                  }`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadIcon className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-semibold mb-2">Drag & Drop Files Here</h3>
                  <p className="text-gray-500 mb-4">or click to browse</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files)}
                  />
                  <Button onClick={(e) => e.stopPropagation()}>Choose Files</Button>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="mt-6 space-y-2">
                    <h4 className="font-semibold">Selected Files:</h4>
                    <div className="space-y-2">
                      {selectedFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <FileText className="h-5 w-5 text-gray-400 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{file.name}</p>
                              <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile(idx);
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="description" className="block text-sm font-medium mb-2">
                      Description (optional)
                    </label>
                    <Textarea
                      id="description"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add a description for your documents..."
                    />
                  </div>
                  <div>
                    <label htmlFor="tags" className="block text-sm font-medium mb-2">
                      Tags (optional, comma-separated)
                    </label>
                    <Input
                      type="text"
                      id="tags"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      placeholder="e.g., invoice, contract, report"
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button
                      onClick={handleUpload}
                      disabled={selectedFiles.length === 0 || uploading}
                      className="flex-1"
                    >
                      {uploading ? (
                        <>
                          <UploadIcon className="h-4 w-4 animate-pulse" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <UploadIcon className="h-4 w-4" />
                          Upload Files
                        </>
                      )}
                    </Button>
                    <Button variant="outline" onClick={clearForm}>
                      Clear
                    </Button>
                  </div>
                  {status && (
                    <Alert variant={status.type === 'success' ? 'success' : 'destructive'}>
                      {status.type === 'success' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4" />
                      )}
                      <AlertDescription>{status.message}</AlertDescription>
                    </Alert>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Supported File Types</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="font-semibold mb-2">Documents:</p>
                <div className="flex flex-wrap gap-2">
                  {['PDF', 'DOC', 'DOCX', 'TXT', 'RTF'].map((type) => (
                    <Badge key={type} variant="secondary">
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-semibold mb-2">Images:</p>
                <div className="flex flex-wrap gap-2">
                  {['JPG', 'PNG', 'GIF', 'BMP'].map((type) => (
                    <Badge key={type} variant="secondary">
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-semibold mb-2">Spreadsheets:</p>
                <div className="flex flex-wrap gap-2">
                  {['XLS', 'XLSX', 'CSV'].map((type) => (
                    <Badge key={type} variant="secondary">
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-semibold mb-2">Other:</p>
                <div className="flex flex-wrap gap-2">
                  {['ZIP', 'RAR'].map((type) => (
                    <Badge key={type} variant="secondary">
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Settings View */}
      {viewMode === 'settings' && (
        <>
          {loadingStats ? (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <Skeleton className="h-8 w-64" />
                  <Skeleton className="h-4 w-96 mt-2" />
                </CardHeader>
              </Card>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i}>
                    <CardContent className="p-6">
                      <Skeleton className="h-16 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : stats ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>System Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-6 flex items-center gap-4">
                        <div className="p-3 bg-primary/10 rounded-lg">
                          <FileText className="h-8 w-8 text-primary" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-primary">{stats.total_documents}</p>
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
                          <p className="text-2xl font-bold text-purple-600">
                            {formatFileSize(stats.total_size)}
                          </p>
                          <p className="text-sm text-gray-600">Total Storage Used</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-6 flex items-center gap-4">
                        <div className="p-3 bg-blue-100 rounded-lg">
                          <FileType className="h-8 w-8 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-blue-600">
                            {Object.keys(stats.content_types).length}
                          </p>
                          <p className="text-sm text-gray-600">Different File Types</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-6 flex items-center gap-4">
                        <div className="p-3 bg-green-100 rounded-lg">
                          <TrendingUp className="h-8 w-8 text-green-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-green-600">
                            {stats.total_size_mb.toFixed(2)} MB
                          </p>
                          <p className="text-sm text-gray-600">Total Size (MB)</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Storage Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {contentTypes.map(([type, count]) => {
                      const percentage = (count / stats.total_documents) * 100;
                      return (
                        <div key={type} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="font-semibold">{type}</p>
                              <p className="text-sm text-gray-500">
                                {count} document{count !== 1 ? 's' : ''}
                              </p>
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

              <Card>
                <CardHeader>
                  <CardTitle>Content Type Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(typeGroups)
                      .sort((a, b) => b[1] - a[1])
                      .map(([mainType, count]) => {
                        const percentage = (count / stats.total_documents) * 100;
                        return (
                          <div key={mainType} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="font-semibold">{mainType}</p>
                                <p className="text-sm text-gray-500">
                                  {count} document{count !== 1 ? 's' : ''}
                                </p>
                              </div>
                              <span className="font-bold text-purple-600">{Math.round(percentage)}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-purple-600 h-2 rounded-full transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <p className="text-red-500">Error loading statistics</p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

