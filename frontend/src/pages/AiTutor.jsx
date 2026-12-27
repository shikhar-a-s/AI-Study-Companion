import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Bot,
  PlusCircle,
  Trash2,
  Sparkles,
  Loader2,
  Layers,
  FileText,
} from 'lucide-react';
import ChatMessage from '../components/ui/ChatMessage';
import { chatApi, documentsApi } from '../services/api';
import toast from 'react-hot-toast';

const exampleQuestions = [
  'Can you explain the main concept of this document simply?',
  'What are the key formulas or definitions mentioned?',
  'Summarize the core arguments and real-world examples.',
  'What possible exam questions could be asked from this material?',
];

export const AiTutor = () => {
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [fetchingDocs, setFetchingDocs] = useState(true);
  const [sessionId, setSessionId] = useState(() => {
    return localStorage.getItem('study_chat_session') || `session_${Date.now()}`;
  });

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your AI Study Companion. Upload a PDF from the sidebar and ask me anything about your course materials.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Load documents
  const loadDocs = async () => {
    try {
      setFetchingDocs(true);
      const res = await documentsApi.list();
      const docs = Array.isArray(res.data) ? res.data : res.data?.documents || [];
      setDocuments(docs);
      // Auto-select all docs
      setSelectedDocIds(docs.map((d) => d.id));
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setFetchingDocs(false);
    }
  };

  useEffect(() => {
    loadDocs();
    const handler = () => loadDocs();
    window.addEventListener('documents-updated', handler);
    return () => window.removeEventListener('documents-updated', handler);
  }, []);

  // Toggle doc selection
  const toggleDocSelection = (id) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllDocs = () => {
    if (selectedDocIds.length === documents.length) {
      setSelectedDocIds([]);
    } else {
      setSelectedDocIds(documents.map((d) => d.id));
    }
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText.trim();
    if (!text || isLoading) return;

    if (documents.length === 0) {
      toast.error('Please upload at least one PDF from the sidebar first.');
      return;
    }

    const userMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      const payload = {
        question: text,
        message: text,
        session_id: sessionId,
        document_ids: selectedDocIds.length > 0 ? selectedDocIds : undefined,
      };

      const res = await chatApi.send(payload);
      const data = res.data;

      const aiMessage = {
        id: `ai_${Date.now()}`,
        role: 'assistant',
        content: data.response || data.answer || data.content || 'Here is what I found in your notes.',
        sources: data.sources || data.citations || [],
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error('Chat error:', err);
      toast.error(err.message || 'Failed to get answer from tutor');
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content:
            '⚠️ I encountered an issue connecting to the AI service. Please verify that the backend server is running, or try asking again.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    const newSession = `session_${Date.now()}`;
    setSessionId(newSession);
    localStorage.setItem('study_chat_session', newSession);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content:
          'Started a fresh session! What topic or document would you like to explore now?',
        timestamp: new Date().toISOString(),
      },
    ]);
    toast.success('Started a new conversation');
  };

  const handleClearHistory = async () => {
    try {
      await chatApi.clearHistory(sessionId);
      handleNewChat();
    } catch (err) {
      handleNewChat();
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-5">
      {/* Left Column: Query Scope */}
      <div className="w-full lg:w-72 shrink-0 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/60 p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700/60">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-500" />
              <span>Query Scope</span>
            </h3>
            {documents.length > 0 && (
              <button
                onClick={selectAllDocs}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
              >
                {selectedDocIds.length === documents.length ? 'Clear all' : 'Select all'}
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-400 mt-2 mb-3">
            Choose which course materials to search through:
          </p>

          {fetchingDocs ? (
            <div className="py-6 text-center text-xs text-slate-400">Loading docs...</div>
          ) : documents.length === 0 ? (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-800 dark:text-amber-300">
              <p className="font-semibold mb-1">No documents yet</p>
              <p className="text-[11px]">Upload PDFs from the sidebar to enable context-aware answers.</p>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 lg:max-h-80 overflow-y-auto pr-1">
              {documents.map((doc) => {
                const isSelected = selectedDocIds.includes(doc.id);
                return (
                  <div
                    key={doc.id}
                    onClick={() => toggleDocSelection(doc.id)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center gap-2.5 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 font-medium'
                        : 'border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <FileText className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="truncate flex-1">
                      {doc.original_name || doc.filename || 'Untitled Document'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* New chat and clear buttons */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-2">
          <button
            onClick={handleNewChat}
            className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm shadow-indigo-500/20"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Chat Session</span>
          </button>
          <button
            onClick={handleClearHistory}
            className="w-full py-1.5 px-3 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear Conversation</span>
          </button>
        </div>
      </div>

      {/* Right Column: Chat Screen */}
      <div className="flex-1 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/60 flex flex-col justify-between overflow-hidden shadow-sm">
        {/* Chat message stream */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {isLoading && (
            <div className="flex items-center gap-3 text-xs text-slate-400 py-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-900/60 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                <span className="ml-2 font-medium">Synthesizing answer from course notes...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Example chips if short conversation */}
        {messages.length <= 2 && (
          <div className="px-4 md:px-6 py-2 border-t border-slate-100 dark:border-slate-700/50">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-500" />
              <span>Suggested Prompts</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {exampleQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  className="px-3 py-1.5 rounded-full text-xs bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-600 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/40">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                documents.length === 0
                  ? 'Upload a PDF from the sidebar first...'
                  : 'Ask a question about the course materials...'
              }
              disabled={documents.length === 0 || isLoading}
              className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading || documents.length === 0}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-sm transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-indigo-500/25"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Ask</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AiTutor;
