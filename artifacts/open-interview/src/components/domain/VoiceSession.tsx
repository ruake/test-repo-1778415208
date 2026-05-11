import { useEffect, useState, useRef } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVoicePractice } from '../../hooks/use-voice-practice';
import { usePracticeStore } from '../../store/practice.store';
import { useProgressStore } from '../../store/progress.store';
import { useUIStore } from '../../store/ui.store';
import { recordAnswerHistory } from '../../lib/indexeddb';
import { haptics } from '../../lib/haptics';

interface Question {
  id: string;
  question: string;
  answer: string;
  channel: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  tags: string[];
}

interface VoiceSessionProps {
  questions: Question[];
  onComplete: () => void;
}

const RATINGS = [
  { key: 'again', label: 'Again', color: 'var(--color-error-text)', bg: 'var(--color-error-bg)' },
  { key: 'hard', label: 'Hard', color: 'var(--color-warning-text)', bg: 'var(--color-warning-bg)' },
  { key: 'good', label: 'Good', color: 'var(--color-brand)', bg: 'var(--color-brand-subtle)' },
  { key: 'easy', label: 'Easy', color: 'var(--color-success-text)', bg: 'var(--color-success-bg)' },
] as const;

export function VoiceSession({ questions, onComplete }: VoiceSessionProps) {
  const [index, setIndex] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);

  const { isListening, transcript, isSupported, speak, startListening, stopListening, resetTranscript } = useVoicePractice();
  const { rateQuestion } = usePracticeStore();
  const { recordAnswer, addXP } = useProgressStore();
  const { addXPToast } = useUIStore();

  const current = questions[index];
  const hasAnswer = isSupported ? transcript.trim().length > 0 : textInput.trim().length > 0;
  const spokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!current) return;
    if (spokenRef.current === current.id) return;
    spokenRef.current = current.id;
    resetTranscript();
    setTextInput('');
    setShowAnswer(false);
    if (isSupported) {
      const intros = [
        "Alright, here's your question.",
        "Okay, next one.",
        "Good. Here's the next question.",
        "Let's continue.",
        "Here we go.",
      ];
      const intro = index === 0
        ? "Let's get started. Here's your first question."
        : intros[index % intros.length];
      // Small pause between intro and question via two separate utterances
      speak(intro + ' ... ' + current.question);
    }
  }, [current, isSupported, speak, resetTranscript, index]);

  const handleRate = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!current) return;
    rateQuestion(current.id, rating);
    recordAnswer(current.id, rating);
    haptics[rating]();
    const xpMap = { again: 2, hard: 5, good: 8, easy: 10 } as const;
    const xp = xpMap[rating];
    addXP(xp);
    addXPToast(xp, `Rated ${rating}`);
    recordAnswerHistory({ questionId: current.id, rating, channel: current.channel, answeredAt: new Date().toISOString() });

    if (index + 1 >= questions.length) {
      onComplete();
    } else {
      setIndex(i => i + 1);
    }
  };

  if (!current) return null;

  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl mx-auto p-4">
      <div className="text-sm font-mono text-[var(--color-text-tertiary)] text-center">
        {index + 1} / {questions.length}
      </div>

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl p-6">
        <p className="text-lg font-medium text-[var(--color-text-primary)]">{current.question}</p>
        {isSupported && (
          <button
            type="button"
            onClick={() => speak(current.question)}
            className="mt-3 text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-brand)] transition-colors flex items-center gap-1"
            aria-label="Replay question"
          >
            🔊 Replay
          </button>
        )}
      </div>

      {isSupported ? (
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={isListening ? stopListening : startListening}
            className="w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg"
            style={{
              background: isListening ? 'var(--color-error-text)' : 'var(--color-brand)',
              color: 'white',
            }}
            aria-label={isListening ? 'Stop listening' : 'Start listening'}
          >
            {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>
          {isListening && (
            <span className="text-xs text-[var(--color-error-text)] animate-pulse">Listening…</span>
          )}
          {transcript && (
            <div className="w-full bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] rounded-lg p-3">
              <p className="text-xs text-[var(--color-text-tertiary)] mb-1">Your answer</p>
              <p className="text-sm text-[var(--color-text-primary)] whitespace-pre-wrap">{transcript}</p>
            </div>
          )}
        </div>
      ) : (
        <textarea
          className="w-full bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] rounded-lg p-3 text-sm text-[var(--color-text-primary)] resize-none min-h-[100px] focus:outline-none focus:border-[var(--color-brand)]"
          placeholder="Voice not supported — type your answer here…"
          value={textInput}
          onChange={e => setTextInput(e.target.value)}
        />
      )}

      {hasAnswer && (
        <Button
          variant="outline"
          className="self-center border-[var(--color-border-strong)]"
          onClick={() => setShowAnswer(v => !v)}
        >
          {showAnswer ? 'Hide Answer' : 'Show Answer'}
        </Button>
      )}

      {showAnswer && (
        <div className="bg-[var(--color-bg-subtle)] border border-[var(--color-border-default)] rounded-xl p-4">
          <p className="text-xs text-[var(--color-text-tertiary)] mb-2">Model Answer</p>
          <p className="text-sm text-[var(--color-text-primary)] whitespace-pre-wrap">{current.answer}</p>
        </div>
      )}

      {hasAnswer && (
        <div className="flex gap-2 justify-center flex-wrap">
          {RATINGS.map(({ key, label, color, bg }) => (
            <button
              key={key}
              type="button"
              onClick={() => handleRate(key)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all hover:scale-105 min-h-[44px]"
              style={{ background: bg, color }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
