import React, { useEffect, useRef, useState } from 'react';

interface SessionTimerProps {
  durationSecs: number;
  onExpire?: () => void;
}

export function SessionTimer({ durationSecs, onExpire }: SessionTimerProps) {
  const [remaining, setRemaining] = useState(durationSecs);
  const onExpireRef = useRef(onExpire);
  const expiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    setRemaining(durationSecs);
    expiredRef.current = false;
  }, [durationSecs]);

  useEffect(() => {
    if (remaining <= 0) {
      if (!expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current?.();
      }
      return;
    }
    const id = setTimeout(() => setRemaining(r => r - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const progress = durationSecs > 0 ? remaining / durationSecs : 0;

  const size = 48;
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - progress * circumference;

  const isWarning = remaining <= 60;
  const isDanger = remaining <= 30;

  return (
    <div data-testid="exam-timer" className="relative flex items-center justify-center" style={{ width: size, height: size }} aria-label={`${minutes} minutes ${seconds} seconds remaining`}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Exam timer: ${minutes} minutes ${seconds} seconds remaining`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-bg-subtle)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isDanger ? 'var(--color-error-text)' : isWarning ? 'var(--color-warning-text)' : 'var(--color-brand)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="font-mono font-bold leading-none tabular-nums"
          style={{
            fontSize: 11,
            color: isDanger ? 'var(--color-error-text)' : isWarning ? 'var(--color-warning-text)' : 'var(--color-text-secondary)',
          }}
        >
          {minutes}:{seconds.toString().padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}
