import React, { useState } from 'react';
import { RotateCw, CheckCircle2, RefreshCw, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export const FlashCard = ({
  card,
  currentIndex,
  totalCards,
  onNext,
  onPrev,
  onMarkMastered,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleNext = () => {
    setIsFlipped(false);
    onNext();
  };

  const handlePrev = () => {
    setIsFlipped(false);
    onPrev();
  };

  return (
    <div className="flex flex-col items-center max-w-xl mx-auto w-full">
      {/* Flip Card Container */}
      <div
        className="w-full h-80 sm:h-96 cursor-pointer perspective-1000 select-none"
        onClick={handleFlip}
      >
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className="relative w-full h-full transform-style-preserve-3d"
        >
          {/* Front Side */}
          <div className="absolute inset-0 w-full h-full backface-hidden p-8 rounded-3xl bg-white dark:bg-slate-800 border-2 border-indigo-200 dark:border-indigo-900/50 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4" /> Question / Concept
              </span>
              <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full font-medium">
                {currentIndex + 1} / {totalCards}
              </span>
            </div>

            <div className="my-auto text-center px-4">
              <h3 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white leading-relaxed">
                {card.question || card.front || card.concept || card.term}
              </h3>
              {card.hint && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 italic">
                  Hint: {card.hint}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs text-indigo-500 dark:text-indigo-400 font-medium pt-4 border-t border-slate-100 dark:border-slate-700/50">
              <RotateCw className="w-3.5 h-3.5" />
              <span>Click to reveal answer</span>
            </div>
          </div>

          {/* Back Side */}
          <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 p-8 rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white border-2 border-indigo-500/40 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-indigo-300">
              <span className="font-semibold uppercase tracking-wider flex items-center gap-1.5 text-cyan-400">
                <CheckCircle2 className="w-4 h-4" /> Explanation & Solution
              </span>
              <span className="bg-white/10 px-2 py-0.5 rounded-full font-medium">
                {currentIndex + 1} / {totalCards}
              </span>
            </div>

            <div className="my-auto text-center px-4 overflow-y-auto max-h-48">
              <p className="text-base md:text-lg leading-relaxed text-indigo-100 font-medium">
                {card.answer || card.back || card.definition || card.explanation}
              </p>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs text-indigo-300 font-medium pt-4 border-t border-white/10">
              <RotateCw className="w-3.5 h-3.5" />
              <span>Click to flip back</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Navigation and Feedback Controls */}
      <div className="flex items-center justify-between w-full mt-6 gap-3">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-2">
          {onMarkMastered && (
            <button
              onClick={() => onMarkMastered(card)}
              className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 text-xs font-semibold hover:bg-emerald-100 transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Mastered</span>
            </button>
          )}
        </div>

        <button
          onClick={handleNext}
          disabled={currentIndex === totalCards - 1}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm shadow-indigo-500/20"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default FlashCard;
