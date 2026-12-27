import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Puzzle,
  Layers,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  BookOpen,
  ArrowRight,
  HelpCircle,
  Loader2,
  Award,
} from 'lucide-react';
import FlashCard from '../components/ui/FlashCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import { documentsApi, puzzlesApi } from '../services/api';
import toast from 'react-hot-toast';

export const Puzzles = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const docIdParam = searchParams.get('docId');

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [puzzleType, setPuzzleType] = useState('flashcards'); // 'flashcards' | 'match' | 'fill'
  const [isLoading, setIsLoading] = useState(false);
  const [fetchingDocs, setFetchingDocs] = useState(true);

  // Generated puzzle payload
  const [puzzleData, setPuzzleData] = useState(null);

  // Flashcards state
  const [flashcardIdx, setFlashcardIdx] = useState(0);
  const [masteredCount, setMasteredCount] = useState(0);

  // Match the Following state
  const [selectedLeft, setSelectedLeft] = useState(null);
  const [matches, setMatches] = useState({}); // { leftId: rightId }
  const [shuffledRights, setShuffledRights] = useState([]);

  // Fill in blank state
  const [fillAnswers, setFillAnswers] = useState({});
  const [fillChecked, setFillChecked] = useState(false);

  useEffect(() => {
    const loadDocs = async () => {
      try {
        setFetchingDocs(true);
        const res = await documentsApi.list();
        const docs = Array.isArray(res.data) ? res.data : res.data?.documents || [];
        setDocuments(docs);

        if (docIdParam && docs.some((d) => String(d.id) === String(docIdParam))) {
          setSelectedDocId(docIdParam);
        } else if (docs.length > 0) {
          setSelectedDocId(docs[0].id);
        }
      } catch (err) {
        console.error('Failed to load documents:', err);
      } finally {
        setFetchingDocs(false);
      }
    };

    loadDocs();
  }, [docIdParam]);

  const handleGenerate = async () => {
    if (!selectedDocId) {
      toast.error('Please choose a course material first');
      return;
    }

    setIsLoading(true);
    setPuzzleData(null);
    setFlashcardIdx(0);
    setMasteredCount(0);
    setMatches({});
    setSelectedLeft(null);
    setFillAnswers({});
    setFillChecked(false);

    try {
      const payload = {
        document_id: selectedDocId,
        puzzle_type: puzzleType,
      };

      const res = await puzzlesApi.generate(payload);
      const data = res.data;
      setPuzzleData(data);

      if (puzzleType === 'match') {
        const pairs = data.pairs || data.items || [];
        // Shuffle rights for matching game
        const rights = pairs.map((p, idx) => ({ id: idx, text: p.definition || p.right || p.answer }));
        setShuffledRights([...rights].sort(() => Math.random() - 0.5));
      }

      toast.success('Study activity ready!');
    } catch (err) {
      console.error('Puzzle generate error:', err);
      toast.error(err.message || 'Failed to generate puzzle');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMatchSelect = (type, item) => {
    if (type === 'left') {
      setSelectedLeft(item);
    } else if (type === 'right' && selectedLeft !== null) {
      setMatches((prev) => ({
        ...prev,
        [selectedLeft.id]: item.id,
      }));
      setSelectedLeft(null);
    }
  };

  if (fetchingDocs) {
    return <LoadingSpinner text="Loading study materials..." />;
  }

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={Puzzle}
        title="No course materials uploaded"
        description="Upload documents to generate interactive flashcards and concept-matching puzzles."
        actionLabel="Go to Documents"
        onAction={() => navigate('/documents')}
      />
    );
  }

  const flashcards = puzzleData?.flashcards || puzzleData?.cards || (Array.isArray(puzzleData) ? puzzleData : []);
  const matchPairs = puzzleData?.pairs || puzzleData?.items || [];
  const fillQuestions = puzzleData?.questions || puzzleData?.blanks || (Array.isArray(puzzleData) ? puzzleData : []);

  return (
    <div className="space-y-8 pb-12">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Interactive Study Puzzles & Memory Cards
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Strengthen neuro-connections through active recall, terminology matching, and sentence completion.
        </p>
      </div>

      {/* Configuration Panel */}
      <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-6">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            Course Material
          </label>
          <select
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.filename || doc.title}
              </option>
            ))}
          </select>
        </div>

        {/* Puzzle Type Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            Activity Type
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'flashcards', label: '3D Flashcards', desc: 'Spaced repetition concept cards' },
              { id: 'match', label: 'Match the Following', desc: 'Pair terms with correct explanations' },
              { id: 'fill', label: 'Fill in the Blank', desc: 'Recall definitions in key sentences' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPuzzleType(p.id)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  puzzleType === p.id
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="font-bold text-sm block mb-1">{p.label}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{p.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-sm transition-all duration-200 flex items-center gap-2 shadow-md shadow-indigo-500/25 disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-cyan-300" />
            )}
            <span>{isLoading ? 'Creating Activity...' : 'Generate Activity'}</span>
          </button>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <LoadingSpinner text="Synthesizing terms, flashcards, and concept connections..." />
        </div>
      )}

      {/* ACTIVITY 1: FLASHCARDS */}
      {!isLoading && puzzleType === 'flashcards' && flashcards.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between max-w-xl mx-auto px-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Mastered: {masteredCount} of {flashcards.length} concepts
            </span>
            <button
              onClick={() => {
                setFlashcardIdx(0);
                setMasteredCount(0);
              }}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Cards</span>
            </button>
          </div>

          <FlashCard
            card={flashcards[flashcardIdx]}
            currentIndex={flashcardIdx}
            totalCards={flashcards.length}
            onNext={() => setFlashcardIdx((prev) => Math.min(flashcards.length - 1, prev + 1))}
            onPrev={() => setFlashcardIdx((prev) => Math.max(0, prev - 1))}
            onMarkMastered={() => {
              setMasteredCount((c) => c + 1);
              if (flashcardIdx < flashcards.length - 1) {
                setFlashcardIdx((idx) => idx + 1);
              } else {
                toast.success('Congratulations! You completed all flashcards!');
              }
            }}
          />
        </div>
      )}

      {/* ACTIVITY 2: MATCH THE FOLLOWING */}
      {!isLoading && puzzleType === 'match' && matchPairs.length > 0 && (
        <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Match Terms with their Definitions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click a term on the left, then click its corresponding definition on the right.
              </p>
            </div>
            <button
              onClick={() => {
                setMatches({});
                setSelectedLeft(null);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Matches</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Terms */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Terms / Concepts
              </h4>
              {matchPairs.map((pair, idx) => {
                const isSelected = selectedLeft?.id === idx;
                const isMatched = matches[idx] !== undefined;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleMatchSelect('left', { id: idx, ...pair })}
                    className={`w-full p-4 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20'
                        : isMatched
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 text-slate-800 dark:text-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">
                        {pair.term || pair.left || pair.question}
                      </span>
                      {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Column: Definitions */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Definitions / Meanings
              </h4>
              {shuffledRights.map((right) => {
                const matchedLeftId = Object.keys(matches).find((k) => matches[k] === right.id);
                const isMatched = matchedLeftId !== undefined;

                return (
                  <button
                    key={right.id}
                    type="button"
                    onClick={() => handleMatchSelect('right', right)}
                    className={`w-full p-4 rounded-2xl border text-left transition-all ${
                      isMatched
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 text-slate-800 dark:text-slate-200 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs md:text-sm">{right.text}</span>
                      {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 ml-2" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ACTIVITY 3: FILL IN THE BLANK */}
      {!isLoading && puzzleType === 'fill' && fillQuestions.length > 0 && (
        <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Complete the Key Course Sentences
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Type the exact term or keyword missing in each statement below.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {fillQuestions.map((item, idx) => {
              const userVal = fillAnswers[idx] || '';
              const correctVal = item.correct_answer || item.answer;
              const isCorrect =
                fillChecked &&
                userVal.trim().toLowerCase() === String(correctVal).trim().toLowerCase();

              return (
                <div
                  key={idx}
                  className="p-4 md:p-5 rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/40 space-y-3"
                >
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                    {idx + 1}. {item.sentence || item.prompt || item.text}
                  </p>

                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      disabled={fillChecked}
                      value={userVal}
                      onChange={(e) =>
                        setFillAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      placeholder="Fill in the blank..."
                      className={`px-4 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-all flex-1 ${
                        fillChecked
                          ? isCorrect
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
                            : 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-300'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-indigo-500/20'
                      }`}
                    />
                    {fillChecked && (
                      <span className="shrink-0">
                        {isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-500" />
                        )}
                      </span>
                    )}
                  </div>

                  {fillChecked && !isCorrect && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      Answer: {correctVal}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            {fillChecked ? (
              <button
                onClick={() => {
                  setFillChecked(false);
                  setFillAnswers({});
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                Try Again
              </button>
            ) : (
              <button
                onClick={() => setFillChecked(true)}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shadow-sm shadow-indigo-500/20"
              >
                Check Answers
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Puzzles;
