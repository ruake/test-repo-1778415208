import { Home, Play, Layers, BookOpen, Library, Edit3, User, History, Bookmark, Settings } from "lucide-react";

export const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "bg-[var(--color-success-bg)] text-[var(--color-success-text)] border-[var(--color-success-bg)]",
  medium: "bg-[var(--color-info-bg)] text-[var(--color-info-text)] border-[var(--color-info-bg)]",
  hard: "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)] border-[var(--color-warning-bg)]",
  expert: "bg-[var(--color-error-bg)] text-[var(--color-error-text)] border-[var(--color-error-bg)]",
};

export const DIFFICULTY_STYLES: Record<string, { bg: string; border: string; text: string }> = {
  easy: { bg: 'var(--color-success-bg)', border: 'var(--color-success-text)', text: 'var(--color-success-text)' },
  medium: { bg: 'var(--color-info-bg)', border: 'var(--color-info-text)', text: 'var(--color-info-text)' },
  hard: { bg: 'var(--color-warning-bg)', border: 'var(--color-warning-text)', text: 'var(--color-warning-text)' },
  expert: { bg: 'var(--color-error-bg)', border: 'var(--color-error-text)', text: 'var(--color-error-text)' },
};

export const CHANNEL_COLORS: Record<string, string> = {
  "system-design": "bg-[var(--color-brand-subtle)] text-[var(--color-brand)]",
  "backend": "bg-[var(--color-info-bg)] text-[var(--color-info-text)]",
  "frontend": "bg-[var(--color-success-bg)] text-[var(--color-success-text)]",
  "kubernetes": "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
  "interview-tips": "bg-[var(--color-brand-subtle)] text-[var(--color-brand)]",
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
  { href: "/flashcards", label: "Cards", icon: Library },
  { href: "/profile", label: "Profile", icon: User },
];

export const SECONDARY_NAV = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/history", label: "History", icon: History },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/settings", label: "Settings", icon: Settings },
];
