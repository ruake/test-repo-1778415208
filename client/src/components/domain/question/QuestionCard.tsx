import { AnswerPanel } from './AnswerPanel'
import { RecallRating } from './RecallRating'
import { DiagramViewer } from './DiagramViewer'
import { useProgressStore } from '../../../store/progress.store'
import { usePracticeStore } from '../../../store/practice.store'

export interface Question {
  id: string
  question: string
  answer: string
  tldr: string
  eli5?: string
  channel: string
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  tags?: string[]
  diagram?: string | null
}

const DIFF_COLORS: Record<string, string> = {
  easy: '#34D399', medium: '#38BDF8', hard: '#FBBF24', expert: '#FB7185',
}

interface Props {
  question: Question
  onRate?: (r: 'again' | 'hard' | 'good' | 'easy') => void
}

export function QuestionCard({ question, onRate }: Props) {
  const { revealed, revealAnswer } = usePracticeStore()
  const { bookmarks, toggleBookmark } = useProgressStore()
  const isBookmarked = bookmarks.includes(question.id)

  return (
    <article
      data-testid="question-card"
      data-question-id={question.id}
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 24,
        position: 'relative',
      }}
      aria-label={`Question: ${question.question}`}
    >
      {/* Difficulty badge */}
      <span data-testid="difficulty-badge" style={{
        position: 'absolute', top: 16, right: 16,
        background: `${DIFF_COLORS[question.difficulty]}22`,
        color: DIFF_COLORS[question.difficulty],
        border: `1px solid ${DIFF_COLORS[question.difficulty]}44`,
        borderRadius: 4, padding: '2px 8px', fontSize: 11, fontWeight: 600,
      }}>
        {question.difficulty}
      </span>

      {/* Channel tag + bookmark */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span data-testid="channel-tag" style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>#{question.channel}</span>
        <button
          onClick={() => toggleBookmark(question.id)}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark (B)'}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: isBookmarked ? '#FBBF24' : 'var(--text-tertiary)' }}
        >
          {isBookmarked ? '★' : '☆'}
        </button>
      </div>

      {/* Question text */}
      <p data-testid="question-text" style={{ color: 'var(--text-primary)', fontSize: 15, lineHeight: 1.625, margin: '0 0 16px', paddingRight: 80 }}>
        {question.question}
      </p>

      {/* Reveal button */}
      {!revealed && (
        <button
          data-testid="reveal-answer-btn"
          onClick={revealAnswer}
          style={{
            background: 'var(--brand)', color: '#fff', border: 'none',
            borderRadius: 6, padding: '8px 16px', fontSize: 14, cursor: 'pointer',
            touchAction: 'manipulation',
          }}
          aria-label="Reveal answer (Space)"
        >
          Reveal Answer
        </button>
      )}

      {/* Answer */}
      <AnswerPanel answer={question.answer} tldr={question.tldr} eli5={question.eli5} revealed={revealed} />

      {/* Diagram */}
      {revealed && question.diagram && <DiagramViewer diagram={question.diagram} />}

      {/* Recall rating */}
      {revealed && onRate && <RecallRating onRate={onRate} />}
    </article>
  )
}
