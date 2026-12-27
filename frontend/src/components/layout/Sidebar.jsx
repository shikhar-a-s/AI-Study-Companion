import React, { useState, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import {
  MessageCircle, BookOpen, ChevronLeft, ChevronRight,
  UploadCloud, FileText, Loader2, X, Trash2,
} from 'lucide-react';
import { documentsApi } from '../../services/api';
import toast from 'react-hot-toast';

const navItems = [
  { path: '/', label: 'Ask Questions', icon: MessageCircle },
  { path: '/summary', label: 'Quick Summary', icon: BookOpen },
];

export const Sidebar = ({ isCollapsed, setIsCollapsed }) => {
  const [documents, setDocuments] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);

  const fetchDocuments = async () => {
    try {
      const res = await documentsApi.list();
      const docs = Array.isArray(res.data) ? res.data : res.data?.documents || [];
      setDocuments(docs);
    } catch (err) {
      console.error('Failed to load documents:', err);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please select a PDF file.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File exceeds 50MB limit.');
      return;
    }
    handleUpload(file);
  };

  const handleUpload = async (file) => {
    setIsUploading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await documentsApi.upload(formData, (p) => setUploadProgress(p));
      toast.success(`"${file.name}" uploaded!`);
      await fetchDocuments();
      // Dispatch a custom event so pages can refresh their doc lists
      window.dispatchEvent(new Event('documents-updated'));
    } catch (err) {
      toast.error(err.message || 'Failed to upload PDF');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id) => {
    try {
      await documentsApi.delete(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      toast.success('Document removed');
      window.dispatchEvent(new Event('documents-updated'));
    } catch (err) {
      toast.error(err.message || 'Failed to delete document');
    }
  };

  return (
    <aside
      className={`fixed top-0 left-0 z-30 h-screen transition-all duration-300 ease-in-out flex flex-col border-r border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm ${
        isCollapsed ? 'w-16' : 'w-56'
      }`}
    >
      {/* Branding */}
      <div className="flex items-center justify-between h-14 px-4 border-b border-gray-100 dark:border-gray-800">
        {!isCollapsed && (
          <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0 shadow-sm">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-small text-sm text-gray-900 dark:text-white whitespace-nowrap block leading-tight">
                AI Study Companion
              </span>
            </div>
          </NavLink>
        )}
        {isCollapsed && (
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center mx-auto shadow-sm">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
        )}
        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {isCollapsed && (
        <button
          onClick={() => setIsCollapsed(false)}
          className="mx-auto mt-3 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}

      {/* Navigation */}
      <nav className="p-2 space-y-0.5 mt-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 border border-blue-100 dark:border-blue-800'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300'}`} />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                  {isCollapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-md shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                      {item.label}
                    </div>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Upload PDF + Document List — only visible when sidebar is expanded */}
      {!isCollapsed && (
        <div className="flex-1 flex flex-col mt-2 border-t border-gray-100 dark:border-gray-800 overflow-hidden">
          {/* Upload button */}
          <div className="p-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleFileSelect}
              disabled={isUploading}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Uploading {uploadProgress}%</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload PDF</span>
                </>
              )}
            </button>

            {/* Upload progress bar */}
            {isUploading && (
              <div className="mt-1.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1 overflow-hidden">
                <div
                  className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>

          {/* Document list */}
          <div className="flex-1 overflow-y-auto px-2 pb-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 px-1 mb-1.5">
              Uploaded PDFs ({documents.length})
            </p>
            {documents.length === 0 ? (
              <p className="text-[11px] text-gray-400 dark:text-gray-500 px-1">
                No PDFs uploaded yet.
              </p>
            ) : (
              <div className="space-y-1">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="group flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate flex-1" title={doc.original_name || doc.filename}>
                      {doc.original_name || doc.filename}
                    </span>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-0.5 rounded text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 hover:text-rose-500 dark:hover:text-rose-400 transition-all"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collapsed: upload icon only */}
      {isCollapsed && (
        <div className="mt-auto mb-4 flex justify-center">
          <button
            onClick={() => {
              setIsCollapsed(false);
              setTimeout(() => fileInputRef.current?.click(), 300);
            }}
            className="p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title="Upload PDF"
          >
            <UploadCloud className="w-4 h-4" />
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
