import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, Filter, FileText, Upload, Sparkles } from 'lucide-react';
import UploadZone from '../components/ui/UploadZone';
import DocumentCard from '../components/ui/DocumentCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import { documentsApi } from '../services/api';
import toast from 'react-hot-toast';

export const Documents = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await documentsApi.list();
      const docs = Array.isArray(res.data) ? res.data : res.data?.documents || [];
      setDocuments(docs);
    } catch (err) {
      console.error('Failed to load documents:', err);
      toast.error('Failed to load documents from backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = async (file, onSuccess) => {
    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await documentsApi.upload(formData, (progress) => {
        setUploadProgress(progress);
      });

      toast.success(`"${file.name}" uploaded and indexed successfully!`);
      if (onSuccess) onSuccess();
      fetchDocuments();
    } catch (err) {
      console.error('Upload error:', err);
      toast.error(err.message || 'Failed to upload document');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (id) => {
    try {
      await documentsApi.delete(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      toast.success('Document removed from vector database');
    } catch (err) {
      toast.error(err.message || 'Failed to delete document');
      throw err;
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const nameMatch = (doc.filename || doc.title || '')
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const statusMatch =
      statusFilter === 'all' ||
      (doc.status || 'ready').toLowerCase() === statusFilter.toLowerCase();
    return nameMatch && statusMatch;
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner / Upload Zone */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            PDF Documents
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Upload course PDF documents. The assistant extracts text and prepares it for intelligent AI summarization.
          </p>
        </div>

        <UploadZone
          onUpload={handleUpload}
          isUploading={isUploading}
          uploadProgress={uploadProgress}
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents by name..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Statuses</option>
              <option value="ready">Ready</option>
              <option value="processing">Processing</option>
              <option value="error">Error</option>
            </select>
          </div>

          <button
            onClick={fetchDocuments}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Documents Grid / States */}
      {loading ? (
        <LoadingSpinner text="Retrieving course documents..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents uploaded yet"
          description="Upload your textbook, lecture slides or notes above to activate AI tutor discussions and quiz generators."
        />
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching documents found"
          description={`No documents match the search query "${searchQuery}". Try a different keyword.`}
          actionLabel="Clear Filter"
          onAction={() => {
            setSearchQuery('');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDocuments.map((doc) => (
            <DocumentCard key={doc.id} doc={doc} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Documents;
