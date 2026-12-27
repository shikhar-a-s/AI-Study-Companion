import React, { useState } from 'react';
import {
  FileText,
  Trash2,
  Layers,
  FileCheck,
  Clock,
  AlertTriangle,
  Loader2,
  CheckCircle,
  ExternalLink,
  Bot,
  BookOpen,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const DocumentCard = ({ doc, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'ready':
      case 'processed':
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle className="w-3 h-3" /> Ready
          </span>
        );
      case 'processing':
      case 'indexing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <Loader2 className="w-3 h-3 animate-spin" /> Processing
          </span>
        );
      case 'error':
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertTriangle className="w-3 h-3" /> Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            {status || 'Indexed'}
          </span>
        );
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(doc.id);
    } finally {
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  const formattedDate = doc.created_at
    ? new Date(doc.created_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently';

  return (
    <div className="group p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Header row with icon and status */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 shrink-0 group-hover:scale-105 transition-transform">
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(doc.status || 'ready')}
          </div>
        </div>

        {/* Title and metadata */}
        <h4
          className="text-base font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 title-tooltip cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          title={doc.filename || doc.title}
          onClick={() => navigate(`/?docId=${doc.id}`)}
        >
          {doc.filename || doc.title || 'Untitled Document'}
        </h4>

        {/* Stats details */}
        <div className="mt-4 grid grid-cols-2 gap-2 py-3 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-slate-400" />
            <span>{doc.page_count ?? doc.pages ?? 'N/A'} Pages</span>
          </div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-slate-400" />
            <span>{doc.chunk_count ?? doc.chunks ?? 'N/A'} Chunks</span>
          </div>
          <div className="flex items-center gap-2 col-span-2 text-[11px] text-slate-400 pt-1 border-t border-slate-200/40 dark:border-slate-800">
            <Clock className="w-3.5 h-3.5" />
            <span>Added on {formattedDate}</span>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate(`/?docId=${doc.id}`)}
            className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors text-xs font-semibold flex items-center gap-1.5"
            title="Generate Summary"
          >
            <BookOpen className="w-4 h-4" />
            <span>Generate Summary</span>
          </button>
        </div>

        {/* Delete confirmation or icon */}
        <div>
          {showConfirm ? (
            <div className="flex items-center gap-1.5">
              <button
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-2 py-1 text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-md transition-colors"
              >
                {isDeleting ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                disabled={isDeleting}
                onClick={() => setShowConfirm(false)}
                className="px-2 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirm(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              title="Delete Document"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentCard;
