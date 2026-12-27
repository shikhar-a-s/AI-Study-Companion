import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen, Sparkles, Copy, Download, Check,
  Loader2, FileText, UploadCloud,
} from 'lucide-react';
import { documentsApi, summariesApi } from '../services/api';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

export const QuickSummary = () => {
  const [documents, setDocuments]           = useState([]);
  const [selectedDocId, setSelectedDocId]   = useState('');
  const [summaryResult, setSummaryResult]   = useState('');
  const [isLoading, setIsLoading]           = useState(false);
  const [isCopied, setIsCopied]             = useState(false);
  const [fetchingDocs, setFetchingDocs]     = useState(true);

  const fetchDocs = async () => {
    try {
      setFetchingDocs(true);
      const res  = await documentsApi.list();
      const docs = Array.isArray(res.data) ? res.data : res.data?.documents || [];
      setDocuments(docs);
      if (docs.length > 0 && !docs.some((d) => String(d.id) === String(selectedDocId))) {
        setSelectedDocId(docs[0].id);
      }
      if (docs.length === 0) setSelectedDocId('');
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setFetchingDocs(false);
    }
  };

  useEffect(() => {
    fetchDocs();
    const handler = () => fetchDocs();
    window.addEventListener('documents-updated', handler);
    return () => window.removeEventListener('documents-updated', handler);
  }, []);

  const handleGenerate = async () => {
    if (!selectedDocId) { toast.error('Please select a PDF first.'); return; }
    setIsLoading(true);
    setSummaryResult('');
    try {
      const res = await summariesApi.generate({ document_id: selectedDocId, summary_type: 'short' });
      setSummaryResult(res.data?.summary || res.data?.content || res.data?.text || 'Summary generated.');
      toast.success('Quick summary generated!');
    } catch (err) {
      toast.error(err.message || 'Failed to generate summary');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!summaryResult) return;
    navigator.clipboard.writeText(summaryResult);
    setIsCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!summaryResult) return;
    const docName = documents.find((d) => String(d.id) === String(selectedDocId))?.filename || 'summary';
    const blob = new Blob([summaryResult], { type: 'text/markdown;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${docName}-quick-summary.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Downloaded!');
  };

  if (fetchingDocs) return <LoadingSpinner text="Loading documents..." />;

  const selectedDocObj = documents.find((d) => String(d.id) === String(selectedDocId));

  return (
    <div className="space-y-6 pb-12">

      {/* Page heading */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <span>Quick Summary</span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">Beta</span>
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Select a PDF and get a concise 10–15 line summary of the key points.
        </p>
      </div>

      {/* No docs state */}
      {documents.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white mx-auto flex items-center justify-center shadow-md">
            <UploadCloud className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">No PDFs Uploaded</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Use the <strong>Upload PDF</strong> button in the sidebar to add a document first.
          </p>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm space-y-6">

          {/* Document selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Select PDF
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white font-medium text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all cursor-pointer"
            >
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.original_name || doc.filename} ({doc.page_count ?? 'N/A'} pages)
                </option>
              ))}
            </select>
          </div>

          {/* Generate button */}
          <div className="flex justify-end">
            <button
              onClick={handleGenerate}
              disabled={isLoading || !selectedDocId}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-semibold text-sm transition-all duration-200 flex items-center gap-2 shadow-md shadow-blue-500/25 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-100"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{isLoading ? 'Generating...' : 'Generate Quick Summary'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="p-10 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-center">
          <LoadingSpinner text="Generating a concise summary of key points..." />
        </div>
      )}

      {/* Result */}
      {!isLoading && summaryResult && (
        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden animate-fade-in">
          {/* Toolbar */}
          <div className="px-6 py-3 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-gray-50 dark:from-gray-800/60 to-blue-50/40 dark:to-blue-900/20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">Quick Summary</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {selectedDocObj?.original_name || selectedDocObj?.filename || 'PDF Document'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-1.5"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{isCopied ? 'Copied!' : 'Copy'}</span>
              </button>
              <button
                onClick={handleDownload}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .MD</span>
              </button>
            </div>
          </div>

          {/* Markdown content */}
          <div className="p-6 md:p-10 prose prose-sm max-w-none
            prose-headings:font-bold prose-headings:text-gray-900 dark:prose-headings:text-white
            prose-h1:text-xl prose-h2:text-lg prose-h3:text-base
            prose-p:text-gray-700 dark:prose-p:text-gray-300 prose-p:leading-relaxed
            prose-li:text-gray-700 dark:prose-li:text-gray-300 prose-li:my-0.5
            prose-strong:text-gray-900 dark:prose-strong:text-white prose-strong:font-semibold
            prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline
            prose-blockquote:border-blue-400 prose-blockquote:bg-blue-50 dark:prose-blockquote:bg-blue-900/20 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r-lg
            prose-code:text-blue-700 dark:prose-code:text-blue-300 prose-code:bg-blue-50 dark:prose-code:bg-blue-900/30 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-xs
            prose-pre:bg-gray-900 prose-pre:text-gray-100
            prose-hr:border-gray-200 dark:prose-hr:border-gray-700">
            <ReactMarkdown>{summaryResult}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuickSummary;
