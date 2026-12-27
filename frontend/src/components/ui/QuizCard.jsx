import React from 'react';
import { CheckCircle2, XCircle, HelpCircle, Check, Info } from 'lucide-react';
import { motion } from 'framer-motion';

export const QuizCard = ({
  questionNumber,
  totalQuestions,
  question,
  selectedAnswer,
  onSelectAnswer,
  isSubmitted = false,
  showExplanation = false,
}) => {
  const type = question.type || 'mcq'; // 'mcq', 'true_false', 'fill_blank'
  const options = question.options || [];
  const correctAnswer = question.correct_answer;
  const explanation = question.explanation;

  const isAnswerCorrect =
    selectedAnswer &&
    String(selectedAnswer).trim().toLowerCase() === String(correctAnswer).trim().toLowerCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-lg relative"
    >
      {/* Top Tag row */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40">
            Question {questionNumber} of {totalQuestions}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium uppercase tracking-wider bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400">
            {type === 'mcq' ? 'Multiple Choice' : type === 'true_false' ? 'True / False' : 'Fill in Blank'}
          </span>
        </div>
        {question.difficulty && (
          <span className="text-xs font-medium text-slate-400 capitalize">
            {question.difficulty}
          </span>
        )}
      </div>

      {/* Question Prompt */}
      <h3 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100 mb-6 leading-snug">
        {question.question || question.text || question.prompt}
      </h3>

      {/* Question Options */}
      {type === 'mcq' && (
        <div className="space-y-3">
          {options.map((option, idx) => {
            const isSelected = selectedAnswer === option;
            const isCorrect = isSubmitted && option === correctAnswer;
            const isWrongSelected = isSubmitted && isSelected && !isCorrect;

            let cardStyles =
              'border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500';

            if (isSelected && !isSubmitted) {
              cardStyles =
                'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20';
            } else if (isCorrect) {
              cardStyles =
                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20';
            } else if (isWrongSelected) {
              cardStyles =
                'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 ring-2 ring-rose-500/20';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isSubmitted}
                onClick={() => onSelectAnswer(option)}
                className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all duration-200 ${cardStyles} disabled:cursor-default`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                      isSelected && !isSubmitted
                        ? 'bg-indigo-600 text-white'
                        : isCorrect
                        ? 'bg-emerald-600 text-white'
                        : isWrongSelected
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="text-sm font-medium">{option}</span>
                </div>

                {isSubmitted && (
                  <div>
                    {isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                    {isWrongSelected && <XCircle className="w-5 h-5 text-rose-600" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {type === 'true_false' && (
        <div className="grid grid-cols-2 gap-4">
          {['True', 'False'].map((opt) => {
            const isSelected = selectedAnswer === opt;
            const isCorrect = isSubmitted && opt.toLowerCase() === String(correctAnswer).toLowerCase();
            const isWrongSelected = isSubmitted && isSelected && !isCorrect;

            let btnStyle =
              'border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/40 text-slate-800 dark:text-slate-200 hover:border-indigo-400';

            if (isSelected && !isSubmitted) {
              btnStyle = 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20';
            } else if (isCorrect) {
              btnStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20';
            } else if (isWrongSelected) {
              btnStyle = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 ring-2 ring-rose-500/20';
            }

            return (
              <button
                key={opt}
                disabled={isSubmitted}
                onClick={() => onSelectAnswer(opt)}
                className={`py-6 px-4 rounded-2xl border font-bold text-base flex flex-col items-center justify-center gap-2 transition-all duration-200 ${btnStyle} disabled:cursor-default`}
              >
                <span>{opt}</span>
                {isSubmitted && (
                  <span>
                    {isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                    {isWrongSelected && <XCircle className="w-5 h-5 text-rose-600" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {type === 'fill_blank' && (
        <div className="space-y-3">
          <input
            type="text"
            disabled={isSubmitted}
            value={selectedAnswer || ''}
            onChange={(e) => onSelectAnswer(e.target.value)}
            placeholder="Type your answer here..."
            className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-all ${
              isSubmitted
                ? isAnswerCorrect
                  ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/20 text-rose-900 dark:text-rose-200'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20 text-slate-900 dark:text-slate-100'
            }`}
          />
          {isSubmitted && !isAnswerCorrect && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              Correct answer: <span className="font-bold">{correctAnswer}</span>
            </p>
          )}
        </div>
      )}

      {/* Explanation banner if submitted */}
      {isSubmitted && (showExplanation || explanation) && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/40 text-xs md:text-sm text-indigo-900 dark:text-indigo-200 flex items-start gap-3"
        >
          <Info className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block mb-0.5 text-indigo-800 dark:text-indigo-300">
              Explanation:
            </span>
            <p className="leading-relaxed text-slate-700 dark:text-slate-300">
              {explanation || 'Refer to the source course material for detailed context on this question.'}
            </p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default QuizCard;
