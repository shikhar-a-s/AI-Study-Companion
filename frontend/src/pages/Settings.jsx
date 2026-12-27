import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Activity,
  Trash2,
  Sparkles,
  Info,
  CheckCircle2,
  XCircle,
  RefreshCw,
  GraduationCap,
  Heart,
  Server,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { healthApi } from '../services/api';
import toast from 'react-hot-toast';

export const Settings = () => {
  const { theme, toggleTheme, isDark } = useTheme();
  const [healthStatus, setHealthStatus] = useState('checking'); // 'ok' | 'error' | 'checking'
  const [healthData, setHealthData] = useState(null);
  const [isClearing, setIsClearing] = useState(false);

  const checkHealth = async () => {
    setHealthStatus('checking');
    try {
      const res = await healthApi.check();
      setHealthStatus('ok');
      setHealthData(res.data);
    } catch (err) {
      setHealthStatus('error');
      setHealthData({ error: err.message });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleClearChatHistory = () => {
    localStorage.removeItem('study_chat_session');
    toast.success('Local chat sessions reset successfully');
  };

  const handleClearAllData = () => {
    if (window.confirm('Are you sure you want to clear all local preferences and saved sessions?')) {
      setIsClearing(true);
      localStorage.clear();
      setTimeout(() => {
        setIsClearing(false);
        toast.success('All local storage cleared. Reloading page...');
        window.location.reload();
      }, 500);
    }
  };

  return (
    <div className="space-y-8 pb-12 max-w-4xl mx-auto">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          System Preferences & Diagnostics
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure appearance, monitor backend API health, and manage storage.
        </p>
      </div>

      {/* Appearance Section */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          {isDark ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
          <span>Interface Appearance</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Switch between high-contrast dark theme and clean light theme for comfortable late-night studying.
        </p>

        <div className="pt-2 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Active Mode: <span className="capitalize font-bold text-indigo-600 dark:text-indigo-400">{theme}</span>
            </p>
            <p className="text-xs text-slate-400">System persists preference across browser sessions</p>
          </div>

          <button
            onClick={toggleTheme}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition-colors flex items-center gap-2 shadow-sm"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Switch to Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600" />
                <span>Switch to Dark</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Backend API Diagnostics */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-indigo-500" />
            <span>Backend API Connectivity</span>
          </h3>
          <button
            onClick={checkHealth}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-check</span>
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {healthStatus === 'checking' && (
              <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin" />
            )}
            {healthStatus === 'ok' && (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            )}
            {healthStatus === 'error' && (
              <XCircle className="w-5 h-5 text-rose-500" />
            )}
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {healthStatus === 'checking' && 'Pinging http://localhost:8000/api/health...'}
                {healthStatus === 'ok' && 'Backend Server Online & Operational'}
                {healthStatus === 'error' && 'Backend Server Offline or Unreachable'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Target: http://localhost:8000 (FastAPI Core)
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
              healthStatus === 'ok'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : healthStatus === 'error'
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
            }`}
          >
            {healthStatus}
          </span>
        </div>
      </div>

      {/* Storage and Cache Actions */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Trash2 className="w-5 h-5 text-rose-500" />
          <span>Data and Session Management</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Reset local active sessions or wipe browser cached preferences.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            onClick={handleClearChatHistory}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Reset Active Chat Session
          </button>
          <button
            onClick={handleClearAllData}
            disabled={isClearing}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-sm shadow-rose-500/20"
          >
            {isClearing ? 'Clearing...' : 'Clear All Local Data'}
          </button>
        </div>
      </div>

      {/* About & SDG 4 Education Badge */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-tr from-indigo-950 via-slate-900 to-slate-950 text-white border border-indigo-500/30 shadow-xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-lg font-bold">AI Course Learning Assistant</h4>
            <p className="text-xs text-indigo-300">Version 1.0.0 Production Release</p>
          </div>
        </div>

        <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
          Engineered to advance <strong>United Nations SDG 4 (Quality Education)</strong> by providing equitable, customized, and verified AI tutoring for learners worldwide. Combines vector semantic search, dense embeddings, and adaptive self-assessment.
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400 border-t border-slate-800">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Citation-backed RAG</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Adaptive AI Question Engine</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-rose-400" />
            <span>Built for Students & Lifelong Learners</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default Settings;
