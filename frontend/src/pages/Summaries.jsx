import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  BookOpen, Sparkles, Copy, Download, Check,
  Loader2, ListOrdered, BookMarked, KeyRound,
  Zap, AlignLeft, Plus, X, UploadCloud, FileText,
} from 'lucide-react';
import { documentsApi, summariesApi } from '../services/api';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import UploadZone from '../components/ui/UploadZone';
import toast from 'react-hot-toast';

const summaryTypes = [
  { id: 'short',        label: 'Short Summary',       icon: AlignLeft,   desc: 'Quick 2-min overview',         color: 'violet' },
  { id: 'detailed',     label: 'Detailed Summary',     icon: BookOpen,    desc: 'Full section-by-section notes', color: 'blue'   },
  { id: 'chapter_wise', label: 'Chapter-wise',         icon: ListOrdered, desc: 'Broken into chapters/units',    color: 'cyan'   },
  { id: 'exam_points',  label: 'Exam Points',          icon: Zap,         desc: 'High-yield focal points',       color: 'amber'  },
  { id: 'definitions',  label: 'Definitions',          icon: KeyRound,    desc: 'Key terms & formulas glossary', color: 'green'  },
  { id: 'last_minute',  label: 'Last-minute Revision', icon: BookMarked,  desc: 'Rapid bullets for exam day',    color: 'rose'   },
];

const colorMap = {
  violet: { card: 'border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-900/20',  icon: 'bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-400', label: 'text-violet-900 dark:text-violet-100', desc: 'text-violet-500 dark:text-violet-400', active: 'border-violet-500 bg-violet-600 text-white', activeIcon: 'bg-white/20 text-white', activeDesc: 'text-violet-200' },
  blue:   { card: 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20',      icon: 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400',     label: 'text-blue-900 dark:text-blue-100',   desc: 'text-blue-500 dark:text-blue-400',   active: 'border-blue-500 bg-blue-600 text-white',   activeIcon: 'bg-white/20 text-white', activeDesc: 'text-blue-200'   },
  cyan:   { card: 'border-cyan-200 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-900/20',      icon: 'bg-cyan-100 dark:bg-cyan-900/50 text-cyan-600 dark:text-cyan-400',     label: 'text-cyan-900 dark:text-cyan-100',   desc: 'text-cyan-500 dark:text-cyan-400',   active: 'border-cyan-500 bg-cyan-600 text-white',   activeIcon: 'bg-white/20 text-white', activeDesc: 'text-cyan-200'   },
  amber:  { card: 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20',    icon: 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400',   label: 'text-amber-900 dark:text-amber-100',  desc: 'text-amber-500 dark:text-amber-400',  active: 'border-amber-500 bg-amber-500 text-white', activeIcon: 'bg-white/20 text-white', activeDesc: 'text-amber-100'  },
  green:  { card: 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20',    icon: 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400',   label: 'text-green-900 dark:text-green-100',  desc: 'text-green-500 dark:text-green-400',  active: 'border-green-500 bg-green-600 text-white', activeIcon: 'bg-white/20 text-white', activeDesc: 'text-green-200'  },
  rose:   { card: 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/20',      icon: 'bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400',     label: 'text-rose-900 dark:text-rose-100',   desc: 'text-rose-500 dark:text-rose-400',   active: 'border-rose-500 bg-rose-600 text-white',   activeIcon: 'bg-white/20 text-white', activeDesc: 'text-rose-200'   },
};

export const Summaries = () => {
  const [searchParams] = useSearchParams();
  const docIdParam = searchParams.get('docId');

  const [documents, setDocuments]           = useState([]);
  const [selectedDocId, setSelectedDocId]   = useState('');
  const [selectedType, setSelectedType]     = useState('detailed');
  const [summaryResult, setSummaryResult]   = useState('');
  const [isLoading, setIsLoading]           = useState(false);
  const [isCopied, setIsCopied]             = useState(false);
  const [fetchingDocs, setFetchingDocs]     = useState(true);
  const [showUpload, setShowUpload]         = useState(false);
  const [isUploading, setIsUploading]       = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const fetchDocs = async (preferredId = null) => {
    try {
      setFetchingDocs(true);
      const res  = await documentsApi.list();
      const docs = Array.isArray(res.data) ? res.data : res.data?.documents || [];
      setDocuments(docs);
      const targetId = preferredId || docIdParam;
      if (targetId && docs.some((d) => String(d.id) === String(targetId))) {
        setSelectedDocId(targetId);
      } else if (docs.length > 0) {
        setSelectedDocId(docs[0].id);
      } else {
        setSelectedDocId('');
      }
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setFetchingDocs(false);
    }
  };

  useEffect(() => { fetchDocs(); }, [docIdParam]);

  const handleUpload = async (file, onSuccess) => {
    setIsUploading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await documentsApi.upload(formData, (p) => setUploadProgress(p));
      toast.success(`"${file.name}" uploaded!`);
      if (onSuccess) onSuccess();
      await fetchDocs(res.data?.id);
      setShowUpload(false);
    } catch (err) {
      toast.error(err.message || 'Failed to upload PDF');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleGenerate = async () => {
    if (!selectedDocId) { toast.error('Please select or upload a PDF first.'); return; }
    setIsLoading(true);
    setSummaryResult('');
    try {
      const res = await summariesApi.generate({ document_id: selectedDocId, summary_type: selectedType });
      setSummaryResult(res.data?.summary || res.data?.content || res.data?.text || 'Summary generated.');
      toast.success('Summary generated!');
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
    link.download = `${docName}-${selectedType}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Downloaded!');
  };

  if (fetchingDocs) return <LoadingSpinner text="Loading documents..." />;

  const selectedDocObj  = documents.find((d) => String(d.id) === String(selectedDocId));
  const selectedTypeObj = summaryTypes.find((t) => t.id === selectedType);

  return (
    <div className="space-y-6 pb-12">

      {/* Page heading */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span>AI PDF Summarizer</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">Beta</span>
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Upload a course PDF and generate tailored summaries, exam notes, or quick revision sheets.
          </p>
        </div>
      </div>

      {/* No docs: upload zone */}
      {documents.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm space-y-5">
          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white mx-auto flex items-center justify-center shadow-md">
              <UploadCloud className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Upload a PDF to Get Started</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Drag & drop your syllabus, slides, or textbook chapter.</p>
            </div>
          </div>
          <UploadZone onUpload={handleUpload} isUploading={isUploading} uploadProgress={uploadProgress} />
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm space-y-6">

          {/* Document selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Selected PDF
              </label>
              <button
                type="button"
                onClick={() => setShowUpload(!showUpload)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1 transition-colors"
              >
                {showUpload
                  ? <><X className="w-3.5 h-3.5" /><span>Cancel</span></>
                  : <><Plus className="w-3.5 h-3.5" /><span>Upload New PDF</span></>}
              </button>
            </div>

            {showUpload && (
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <UploadZone onUpload={handleUpload} isUploading={isUploading} uploadProgress={uploadProgress} />
              </div>
            )}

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

          {/* Summary type cards */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3">
              Summary Type
            </label>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
              {summaryTypes.map((type) => {
                const Icon    = type.icon;
                const isSelected = selectedType === type.id;
                const c = colorMap[type.color];
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setSelectedType(type.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all duration-150 flex flex-col gap-1.5 ${
                      isSelected ? c.active : c.card + ' hover:shadow-sm hover:scale-[1.01]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`p-1.5 rounded-lg ${isSelected ? c.activeIcon : c.icon}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className={`font-semibold text-sm ${isSelected ? 'text-white' : c.label}`}>
                        {type.label}
                      </span>
                    </div>
                    <p className={`text-[11px] leading-snug ${isSelected ? c.activeDesc : c.desc}`}>
                      {type.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Generate button */}
          <div className="flex justify-end">
            <button
              onClick={handleGenerate}
              disabled={isLoading || !selectedDocId}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-semibold text-sm transition-all duration-200 flex items-center gap-2 shadow-md shadow-blue-500/25 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-100"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{isLoading ? 'Generating...' : 'Generate Summary'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="p-10 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-center">
          <LoadingSpinner text="Extracting text, analyzing content, and generating summary..." />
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
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">{selectedTypeObj?.label}</h4>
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

export default Summaries;
