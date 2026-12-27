import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, User, ChevronDown, ChevronUp, BookOpen, Copy, Check, Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const ChatMessage = ({ message, isTyping = false }) => {
  const [showSources, setShowSources] = useState(false);
  const [copied, setCopied] = useState(false);

  const isUser = message.sender === 'user' || message.role === 'user';
  const sources = message.sources || message.citations || [];

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text || message.content || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex gap-3.5 my-4 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {/* AI Avatar */}
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0 mt-0.5">
          <Bot className="w-4 h-4" />
        </div>
      )}

      {/* Message Box */}
      <div className={`max-w-[85%] md:max-w-[75%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`relative px-4 py-3.5 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-tr-xs shadow-md shadow-indigo-500/15'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-xs border border-slate-200 dark:border-slate-700/60 shadow-sm'
          }`}
        >
          {isUser ? (
            <div className="whitespace-pre-wrap">{message.text || message.content}</div>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-semibold prose-a:text-indigo-500 prose-pre:bg-slate-900 prose-pre:text-slate-100">
              <ReactMarkdown>{message.text || message.content || ''}</ReactMarkdown>
            </div>
          )}

          {/* Copy button for AI replies */}
          {!isUser && !isTyping && (
            <button
              onClick={handleCopy}
              className="absolute top-2.5 right-2.5 p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
              title="Copy message"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* Source Citations Section */}
        {!isUser && sources && sources.length > 0 && (
          <div className="mt-2 w-full">
            <button
              onClick={() => setShowSources(!showSources)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800/40"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{sources.length} Verified {sources.length === 1 ? 'Source' : 'Sources'}</span>
              {showSources ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <AnimatePresence>
              {showSources && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-2 space-y-2 overflow-hidden"
                >
                  {sources.map((src, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200 mb-1">
                        <span className="truncate flex items-center gap-1">
                          <Quote className="w-3 h-3 text-indigo-500" />
                          {src.document_title || src.document_name || src.source || `Reference #${idx + 1}`}
                        </span>
                        {(src.page || src.page_number) && (
                          <span className="text-[10px] bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300">
                            Page {src.page || src.page_number}
                          </span>
                        )}
                      </div>
                      <p className="italic text-slate-500 dark:text-slate-400 line-clamp-3">
                        "{src.text || src.content || src.snippet || ''}"
                      </p>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Message timestamp */}
        <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
          {message.timestamp
            ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Just now'}
        </span>
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0 mt-0.5">
          <User className="w-4 h-4" />
        </div>
      )}
    </motion.div>
  );
};

export default ChatMessage;
