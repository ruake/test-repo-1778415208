interface DailyGoalRingProps {
  current: number;
  goal: number;
  size?: number;
  strokeWidth?: number;
}

export function DailyGoalRing({ current, goal, size = 80, strokeWidth = 7 }: DailyGoalRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(current / Math.max(goal, 1), 1);
  const offset = circumference - progress * circumference;
  const isComplete = current >= goal;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
       <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="progressbar" aria-label={`Daily goal: ${current} of ${goal} completed`} aria-valuenow={current} aria-valuemin={0} aria-valuemax={Math.max(goal, 1)}>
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
          stroke={isComplete ? 'var(--color-success-text)' : 'var(--color-brand)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.0, 0.0, 0.2, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono font-bold text-[var(--color-text-primary)] leading-none" style={{ fontSize: size * 0.22 }}>
          {current}
        </span>
        <span className="font-mono text-[var(--color-text-tertiary)] leading-none" style={{ fontSize: size * 0.15 }}>
          /{goal}
        </span>
      </div>
    </div>
  );
}
