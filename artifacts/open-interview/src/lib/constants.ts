import { Home, Play, Layers, BookOpen, Library, Edit3, User, History, Bookmark } from "lucide-react";

export const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "bg-[var(--color-success-bg)] text-[var(--color-success-text)] border-[var(--color-success-bg)]",
  medium: "bg-[var(--color-info-bg)] text-[var(--color-info-text)] border-[var(--color-info-bg)]",
  hard: "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)] border-[var(--color-warning-bg)]",
  expert: "bg-[var(--color-error-bg)] text-[var(--color-error-text)] border-[var(--color-error-bg)]",
};

export const RATING_COLORS: Record<string, string> = {
  again: "text-[var(--color-recall-again)] bg-[var(--color-error-bg)]",
  hard: "text-[var(--color-recall-hard)] bg-[var(--color-warning-bg)]",
  good: "text-[var(--color-recall-good)] bg-[var(--color-info-bg)]",
  easy: "text-[var(--color-recall-easy)] bg-[var(--color-success-bg)]",
};

export const CHANNEL_COLORS: Record<string, string> = {
  "system-design": "bg-[var(--color-brand-subtle)] text-[var(--color-brand)]",
  "backend": "bg-[var(--color-info-bg)] text-[var(--color-info-text)]",
  "frontend": "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
  "kubernetes": "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
};

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: Play },
  { href: "/channels", label: "Channels", icon: Layers },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/flashcards", label: "Flashcards", icon: Library },
  { href: "/blog", label: "Blog", icon: Edit3 },
];

export const MOBILE_NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: Play },
  { href: "/channels", label: "Channels", icon: Layers },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/profile", label: "Profile", icon: User },
];

export const SECONDARY_NAV = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/history", label: "History", icon: History },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
];
