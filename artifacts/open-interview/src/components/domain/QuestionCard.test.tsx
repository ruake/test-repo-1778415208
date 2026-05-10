import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react' // render used via renderCard helper
import { TooltipProvider } from '@/components/ui/tooltip'
import { QuestionCard } from './QuestionCard'

function renderCard(props: Parameters<typeof QuestionCard>[0]) {
  return render(
    <TooltipProvider>
      <QuestionCard {...props} />
    </TooltipProvider>
  )
}

// Mock all stores
vi.mock('../../store/practice.store', () => ({
  usePracticeStore: vi.fn(() => ({ rateQuestion: vi.fn(), responses: {} })),
}))

vi.mock('../../store/progress.store', () => ({
  useProgressStore: vi.fn((selector?: (s: unknown) => unknown) => {
    const state = {
      bookmarks: [],
      toggleBookmark: vi.fn(),
      recordAnswer: vi.fn(),
      addXP: vi.fn(),
      srsCards: {},
    }
    return selector ? selector(state) : state
  }),
}))

vi.mock('../../store/ui.store', () => ({
  useUIStore: vi.fn(() => ({ addXPToast: vi.fn() })),
}))

vi.mock('../../lib/indexeddb', () => ({
  recordAnswerHistory: vi.fn(),
}))

vi.mock('../../lib/haptics', () => ({
  haptics: { light: vi.fn(), again: vi.fn(), hard: vi.fn(), good: vi.fn(), easy: vi.fn() },
}))

const defaultProps = {
  id: 'q1',
  question: 'What is a closure?',
  answer: 'A closure is a function that captures its lexical scope.',
  difficulty: 'easy' as const,
  channel: 'javascript',
}

describe('QuestionCard', () => {
  it('renders the question text', () => {
    renderCard(defaultProps)
    expect(screen.getByTestId('question-text')).toHaveTextContent('What is a closure?')
  })

  it('shows reveal button when not revealed', () => {
    renderCard({ ...defaultProps, revealed: false })
    expect(screen.getByTestId('reveal-answer-btn')).toBeInTheDocument()
  })

  it('does NOT render answer panel when revealed=false', () => {
    renderCard({ ...defaultProps, revealed: false })
    expect(screen.queryByTestId('answer-panel')).not.toBeInTheDocument()
  })

  it('renders answer panel when revealed=true', () => {
    renderCard({ ...defaultProps, revealed: true })
    expect(screen.getByTestId('answer-panel')).toBeInTheDocument()
    expect(screen.getByText(/A closure is a function/)).toBeInTheDocument()
  })

  it('renders difficulty badge', () => {
    renderCard(defaultProps)
    expect(screen.getByTestId('difficulty-badge')).toHaveTextContent('easy')
  })
})
