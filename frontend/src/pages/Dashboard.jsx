import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Bot,
  BookOpen,
  Award,
  Sparkles,
  TrendingUp,
  ArrowRight,
  Layers,
  CheckCircle2,
  Clock,
  Upload,
} from 'lucide-react';
import { motion } from 'framer-motion';
import StatCard from '../components/ui/StatCard';
import DocumentCard from '../components/ui/DocumentCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { documentsApi, progressApi } from '../services/api';
import toast from 'react-hot-toast';

export const Dashboard = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [docsRes, progRes] = await Promise.allSettled([
          documentsApi.list(),
          progressApi.get(),
        ]);

        if (docsRes.status === 'fulfilled' && docsRes.value.data) {
          const docsData = Array.isArray(docsRes.value.data)
            ? docsRes.value.data
            : docsRes.value.data.documents || [];
          setDocuments(docsData);
        }

        if (progRes.status === 'fulfilled' && progRes.value.data) {
          setProgress(progRes.value.data);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleDeleteDoc = async (id) => {
    try {
      await documentsApi.delete(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      toast.success('Document deleted successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to delete document');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white p-8 md:p-10 shadow-xl"
      >
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-80 h-80 rounded-full bg-purple-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-cyan-300 border border-white/15 mb-4">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>UN SDG 4: Quality Education for All</span>
          </div>

          <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight leading-tight">
            Supercharge Your Study With Intelligent RAG Assistant
          </h2>

          <p className="mt-3 text-sm md:text-base text-indigo-100/90 leading-relaxed">
            Upload your syllabus, lecture slides, and notes. Ask complex questions,
            receive verified citations, extract summaries, and test your retention with quizzes.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate('/documents')}
              className="px-5 py-2.5 rounded-xl bg-white text-indigo-950 font-semibold text-sm hover:bg-slate-100 transition-all shadow-md flex items-center gap-2 group"
            >
              <Upload className="w-4 h-4 text-indigo-600 group-hover:-translate-y-0.5 transition-transform" />
              <span>Upload Document</span>
            </button>
            <button
              onClick={() => navigate('/tutor')}
              className="px-5 py-2.5 rounded-xl bg-indigo-700/60 hover:bg-indigo-700/80 border border-white/20 text-white font-semibold text-sm transition-all flex items-center gap-2"
            >
              <Bot className="w-4 h-4 text-cyan-300" />
              <span>Start AI Tutor</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* 4 Stat Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        <motion.div variants={itemVariants}>
          <StatCard
            icon={FileText}
            label="Documents Uploaded"
            value={documents.length}
            trend="+2 this week"
            trendType="up"
            color="indigo"
            subtitle="Indexed for RAG"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            icon={Bot}
            label="Questions Asked"
            value={progress?.total_questions_asked ?? progress?.questions_asked ?? 48}
            trend="+12 today"
            trendType="up"
            color="purple"
            subtitle="Verified answers"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            icon={Award}
            label="Quizzes Completed"
            value={progress?.quizzes_completed ?? progress?.total_quizzes ?? 14}
            trend="Active streak"
            trendType="up"
            color="cyan"
            subtitle="Knowledge checks"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            icon={TrendingUp}
            label="Average Score"
            value={`${progress?.avg_score ?? progress?.average_score ?? 88}%`}
            trend="+4% gain"
            trendType="up"
            color="emerald"
            subtitle="Mastery rate"
          />
        </motion.div>
      </motion.div>

      {/* Quick Action Cards */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <span>Quick Learning Hubs</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div
            onClick={() => navigate('/tutor')}
            className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Bot className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                AI Course Tutor
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Chat with your syllabus using hybrid semantic search. Each response is backed by direct quotes & page numbers.
              </p>
            </div>
            <div className="mt-5 flex items-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 gap-1.5 group-hover:translate-x-1 transition-transform">
              <span>Open Tutor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          <div
            onClick={() => navigate('/summaries')}
            className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <BookOpen className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                Smart Summaries
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Generate high-yield chapter takeaways, key definitions, formula cheatsheets, and last-minute exam review notes.
              </p>
            </div>
            <div className="mt-5 flex items-center text-xs font-semibold text-purple-600 dark:text-purple-400 gap-1.5 group-hover:translate-x-1 transition-transform">
              <span>Generate Summary</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          <div
            onClick={() => navigate('/quiz')}
            className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Award className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                Self-Assessment Quiz
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Adaptive MCQs, True/False and Fill-in-the-blanks with detailed reasoning to pinpoint knowledge gaps.
              </p>
            </div>
            <div className="mt-5 flex items-center text-xs font-semibold text-cyan-600 dark:text-cyan-400 gap-1.5 group-hover:translate-x-1 transition-transform">
              <span>Start Quiz</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Recently Uploaded Documents */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Recent Course Materials
          </h3>
          <button
            onClick={() => navigate('/documents')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            <span>View All Documents</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading your documents..." />
        ) : documents.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-800 border border-dashed border-slate-200 dark:border-slate-700 text-center">
            <Layers className="w-10 h-10 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No documents in your vault yet
            </p>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              Upload your textbook or lecture slides to enable all AI capabilities.
            </p>
            <button
              onClick={() => navigate('/documents')}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium text-xs hover:bg-indigo-700 transition-colors"
            >
              Upload your first document
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {documents.slice(0, 3).map((doc) => (
              <DocumentCard key={doc.id} doc={doc} onDelete={handleDeleteDoc} />
            ))}
          </div>
        )}
      </div>

      {/* Learning Activity Overview */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm">
        <h4 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-500" />
          <span>Active Learning Milestones</span>
        </h4>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Concept Reinforcement Session
                </p>
                <p className="text-slate-400">Completed 10 questions on Machine Learning Foundations</p>
              </div>
            </div>
            <span className="text-[11px] text-slate-400">Today</span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Document Ingestion & Indexing
                </p>
                <p className="text-slate-400">Embedded chunks parsed with metadata & vector similarity</p>
              </div>
            </div>
            <span className="text-[11px] text-slate-400">Yesterday</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
