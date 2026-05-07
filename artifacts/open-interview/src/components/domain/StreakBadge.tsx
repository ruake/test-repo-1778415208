interface StreakBadgeProps {
  streak: number;
  size?: 'sm' | 'md' | 'lg';
}

export function StreakBadge({ streak, size = 'md' }: StreakBadgeProps) {
  const sizeClasses = {
    sm: 'text-sm px-2 py-1 gap-1',
    md: 'text-base px-3 py-1.5 gap-1.5',
    lg: 'text-lg px-4 py-2 gap-2',
  };

  const flameSizes = { sm: 14, md: 18, lg: 22 };
  const flameSize = flameSizes[size];

  return (
    <div
      className={`inline-flex items-center rounded-lg border font-semibold font-mono ${sizeClasses[size]}`}
      style={{
        background: streak > 0 ? 'var(--color-warning-bg)' : 'var(--color-bg-subtle)',
        borderColor: streak > 0 ? 'var(--color-warning-text)' : 'var(--color-border-default)',
        color: streak > 0 ? 'var(--color-warning-text)' : 'var(--color-text-tertiary)',
      }}
    >
      <svg
        width={flameSize}
        height={flameSize}
        viewBox="0 0 24 24"
        fill={streak > 0 ? 'currentColor' : 'none'}
        stroke={streak > 0 ? 'none' : 'currentColor'}
        strokeWidth={streak > 0 ? 0 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 3z" />
      </svg>
      <span>{streak}</span>
      {size !== 'sm' && <span className="text-[0.7em] opacity-70">day{streak !== 1 ? 's' : ''}</span>}
    </div>
  );
}
