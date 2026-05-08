export interface Badge {
  id: string
  label: string
  icon: string
  unlockedAt: string
}

export interface BadgeDef {
  id: string
  label: string
  icon: string
  description: string
}

export const BADGE_DEFS: BadgeDef[] = [
  { id: 'first-answer',  label: 'First Answer',   icon: 'Star',      description: 'Answer your first question' },
  { id: 'streak-7',      label: 'Week Streak',     icon: 'TrendingUp', description: '7-day practice streak' },
  { id: '100-questions', label: 'Century',          icon: 'BookOpen',  description: 'Answer 100 questions' },
  { id: 'xp-1000',       label: 'XP Milestone',    icon: 'Zap',       description: 'Earn 1000 XP' },
  { id: 'daily-goal',    label: 'Daily Champion',  icon: 'Target',    description: 'Hit daily goal' },
];

export function isBadgeEarned(defId: string, earnedBadges: { id: string }[]): boolean {
  return earnedBadges.some(b => b.id === defId);
}

export function getBadgeDef(id: string): BadgeDef | undefined {
  return BADGE_DEFS.find(b => b.id === id);
}
