import { Sparkles } from 'lucide-react';
import { CAREBOT_COPY, CAREBOT_QUICK_QUESTIONS } from './carebot.config';

interface CareBotQuickQuestionsProps {
  disabled: boolean;
  questions?: string[];
  onSelectQuestion: (question: string) => void;
}

export function CareBotQuickQuestions({
  disabled,
  questions,
  onSelectQuestion,
}: CareBotQuickQuestionsProps) {
  const promptList =
    questions && questions.length > 0 ? questions : CAREBOT_QUICK_QUESTIONS;
  return (
    <div className="pt-1 pb-2">
      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#00749c] mb-2">
        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{CAREBOT_COPY.quickQuestionsHeading}</span>
      </p>
      <div className="flex flex-wrap gap-1.5">
        {promptList.map((question) => (
          <button
            key={question}
            type="button"
            disabled={disabled}
            onClick={() => onSelectQuestion(question)}
            className="text-left rounded-xl border border-[#d4e0e6] bg-white hover:bg-[#eef6f9] hover:border-[#00749c] px-3 py-1.5 text-xs font-medium text-[#003b4f] transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}
