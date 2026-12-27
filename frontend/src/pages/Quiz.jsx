import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Award,
  Sparkles,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  Sliders,
  History,
  TrendingUp,
  HelpCircle,
  Loader2,
} from 'lucide-react';
import QuizCard from '../components/ui/QuizCard';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import { documentsApi, quizApi } from '../services/api';
import toast from 'react-hot-toast';

export const Quiz = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const docIdParam = searchParams.get('docId');

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [quizType, setQuizType] = useState('mcq'); // 'mcq', 'true_false', 'fill_blank', 'mixed'
  const [difficulty, setDifficulty] = useState('medium'); // 'easy', 'medium', 'hard'
  const [numQuestions, setNumQuestions] = useState(5);

  const [quizState, setQuizState] = useState('config'); // 'config' | 'playing' | 'results'
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchingDocs, setFetchingDocs] = useState(true);

  // Past quiz history
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Fetch docs and history
  useEffect(() => {
    const initData = async () => {
      try {
        setFetchingDocs(true);
        const [docsRes, histRes] = await Promise.allSettled([
          documentsApi.list(),
          quizApi.getHistory(),
        ]);

        if (docsRes.status === 'fulfilled' && docsRes.value.data) {
          const docs = Array.isArray(docsRes.value.data)
            ? docsRes.value.data
            : docsRes.value.data?.documents || [];
          setDocuments(docs);
          if (docIdParam && docs.some((d) => String(d.id) === String(docIdParam))) {
            setSelectedDocId(docIdParam);
          } else if (docs.length > 0) {
            setSelectedDocId(docs[0].id);
          }
        }

        if (histRes.status === 'fulfilled' && histRes.value.data) {
          const hist = Array.isArray(histRes.value.data)
            ? histRes.value.data
            : histRes.value.data?.quizzes || [];
          setHistory(hist);
        }
      } catch (err) {
        console.error('Error fetching quiz initial data:', err);
      } finally {
        setFetchingDocs(false);
      }
    };

    initData();
  }, [docIdParam]);

  // Timer effect
  useEffect(() => {
    let interval = null;
    if (timerActive) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timerActive]);

  const handleStartQuiz = async () => {
    if (!selectedDocId) {
      toast.error('Please select a course document first');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        document_id: selectedDocId,
        quiz_type: quizType,
        difficulty: difficulty,
        num_questions: numQuestions,
      };

      const res = await quizApi.generate(payload);
      const generatedQuestions =
        res.data?.questions || res.data?.items || (Array.isArray(res.data) ? res.data : []);

      if (generatedQuestions.length === 0) {
        throw new Error('No questions could be generated from this document.');
      }

      setQuestions(generatedQuestions);
      setCurrentIdx(0);
      setUserAnswers({});
      setTimerSeconds(0);
      setTimerActive(true);
      setQuizState('playing');
      toast.success('Quiz generated! Good luck!');
    } catch (err) {
      console.error('Quiz start error:', err);
      toast.error(err.message || 'Failed to generate quiz');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAnswer = (ans) => {
    setUserAnswers((prev) => ({
      ...prev,
      [currentIdx]: ans,
    }));
  };

  const handleFinishQuiz = async () => {
    setTimerActive(false);

    // Calculate score locally
    let correctCount = 0;
    questions.forEach((q, idx) => {
      const userAns = userAnswers[idx];
      const correctAns = q.correct_answer;
      if (
        userAns &&
        String(userAns).trim().toLowerCase() === String(correctAns).trim().toLowerCase()
      ) {
        correctCount++;
      }
    });

    const calculatedScore = Math.round((correctCount / questions.length) * 100);

    // Submit results to backend
    try {
      await quizApi.submit({
        document_id: selectedDocId,
        score: calculatedScore,
        correct_count: correctCount,
        total_questions: questions.length,
        answers: userAnswers,
        time_seconds: timerSeconds,
      });
      // Refresh history
      quizApi.getHistory().then((res) => {
        const hist = Array.isArray(res.data) ? res.data : res.data?.quizzes || [];
        setHistory(hist);
      });
    } catch (err) {
      console.warn('Could not persist quiz submission:', err);
    }

    setQuizState('results');
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (fetchingDocs) {
    return <LoadingSpinner text="Loading quiz modules and materials..." />;
  }

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={Award}
        title="No course materials uploaded"
        description="Upload textbooks or lecture slides first to auto-generate custom quizzes."
        actionLabel="Go to Documents"
        onAction={() => navigate('/documents')}
      />
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Active Knowledge Quiz Arena
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Challenge yourself with AI-generated questions to solidify your retention and pinpoint concepts needing review.
        </p>
      </div>

      {/* STATE 1: CONFIGURATION */}
      {quizState === 'config' && (
        <div className="space-y-8">
          <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm space-y-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-500" />
              <span>Configure Your Assessment</span>
            </h3>

            {/* Document selection */}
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

            {/* Question Format */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Question Style
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'mcq', label: 'Multiple Choice (MCQ)' },
                  { id: 'true_false', label: 'True / False' },
                  { id: 'fill_blank', label: 'Fill in the Blank' },
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setQuizType(type.id)}
                    className={`py-3 px-4 rounded-xl border text-sm font-semibold transition-all ${
                      quizType === type.id
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty and Question count */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Difficulty Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['easy', 'medium', 'hard'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`py-2.5 rounded-xl border text-xs font-bold uppercase transition-all ${
                        difficulty === lvl
                          ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Number of Questions
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[5, 10, 15].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setNumQuestions(num)}
                      className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${
                        numQuestions === num
                          ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {num} Questions
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Start Button */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={handleStartQuiz}
                disabled={isLoading}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-sm transition-all duration-200 flex items-center gap-2 shadow-md shadow-indigo-500/25 disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                )}
                <span>{isLoading ? 'Generating Questions...' : 'Start Assessment'}</span>
              </button>
            </div>
          </div>

          {/* Past History Table */}
          {history.length > 0 && (
            <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm">
              <h4 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-500" />
                <span>Recent Quiz History</span>
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase tracking-wider">
                      <th className="pb-3 font-semibold">Date</th>
                      <th className="pb-3 font-semibold">Document / Topic</th>
                      <th className="pb-3 font-semibold">Score</th>
                      <th className="pb-3 font-semibold">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {history.slice(0, 5).map((h, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-900/30">
                        <td className="py-3 text-slate-500">
                          {h.created_at ? new Date(h.created_at).toLocaleDateString() : 'Recent'}
                        </td>
                        <td className="py-3 font-medium text-slate-800 dark:text-slate-200">
                          {h.document_title || h.document_name || 'Course Document'}
                        </td>
                        <td className="py-3 font-bold text-indigo-600 dark:text-indigo-400">
                          {h.score}%
                        </td>
                        <td className="py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold ${
                              h.score >= 80
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : h.score >= 60
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                            }`}
                          >
                            {h.score >= 80 ? 'Mastered' : h.score >= 60 ? 'Passing' : 'Review needed'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STATE 2: PLAYING QUIZ */}
      {quizState === 'playing' && questions.length > 0 && (
        <div className="space-y-6 max-w-3xl mx-auto">
          {/* Header Row: Progress and Timer */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <div className="w-32 md:w-48 bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800/40">
              <Clock className="w-4 h-4" />
              <span>{formatTimer(timerSeconds)}</span>
            </div>
          </div>

          {/* Current Question Card */}
          <QuizCard
            questionNumber={currentIdx + 1}
            totalQuestions={questions.length}
            question={questions[currentIdx]}
            selectedAnswer={userAnswers[currentIdx]}
            onSelectAnswer={handleSelectAnswer}
            isSubmitted={false}
          />

          {/* Navigation Controls */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
              disabled={currentIdx === 0}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40 flex items-center gap-1.5 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                onClick={() => setCurrentIdx((prev) => prev + 1)}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm shadow-indigo-500/20"
              >
                <span>Next Question</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinishQuiz}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-500/20 hover:scale-105"
              >
                Submit Assessment
              </button>
            )}
          </div>
        </div>
      )}

      {/* STATE 3: RESULTS & REVIEW */}
      {quizState === 'results' && (
        <div className="space-y-8 max-w-3xl mx-auto">
          {/* Result Card */}
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-lg text-center relative overflow-hidden">
            <div className="w-20 h-20 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center mb-4 ring-8 ring-indigo-500/10">
              <Award className="w-10 h-10" />
            </div>

            <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
              Quiz Completed!
            </h3>

            {/* Score calculation */}
            {(() => {
              let correct = 0;
              questions.forEach((q, idx) => {
                const u = userAnswers[idx];
                const c = q.correct_answer;
                if (u && String(u).trim().toLowerCase() === String(c).trim().toLowerCase()) {
                  correct++;
                }
              });
              const pct = Math.round((correct / questions.length) * 100);

              return (
                <div className="mt-4">
                  <div className="text-5xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-1">
                    {pct}%
                  </div>
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    You answered {correct} out of {questions.length} questions correctly.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Time taken: {formatTimer(timerSeconds)}
                  </p>
                </div>
              );
            })()}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => {
                  setUserAnswers({});
                  setCurrentIdx(0);
                  setTimerSeconds(0);
                  setTimerActive(true);
                  setQuizState('playing');
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-2 hover:bg-slate-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake Quiz</span>
              </button>
              <button
                onClick={() => setQuizState('config')}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-2 shadow-sm shadow-indigo-500/20 transition-colors"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Configure New Quiz</span>
              </button>
            </div>
          </div>

          {/* Question-by-question Review Section */}
          <div className="space-y-4">
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              Question-by-Question Review
            </h4>

            {questions.map((q, idx) => (
              <QuizCard
                key={idx}
                questionNumber={idx + 1}
                totalQuestions={questions.length}
                question={q}
                selectedAnswer={userAnswers[idx]}
                onSelectAnswer={() => {}}
                isSubmitted={true}
                showExplanation={true}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Quiz;
