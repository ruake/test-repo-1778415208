import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AlertCircle, Search, Home, BookOpen, MessageSquare, Layers, User, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";

const quickLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: MessageSquare },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/flashcards", label: "Flashcards", icon: Layers },
  { href: "/profile", label: "Profile", icon: User },
];

export default function NotFound() {
  const [query, setQuery] = useState("");
  const [, setLocation] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);

  const hasQuery = query.trim().length > 0;
  const filteredLinks = hasQuery
    ? quickLinks.filter((link) =>
        link.label.toLowerCase().includes(query.toLowerCase())
      )
    : quickLinks;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      setLocation(`/?q=${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <div data-testid="404-page" className="min-h-screen w-full flex items-center justify-center bg-[var(--color-bg-base)]">
      <Card className="w-full max-w-md mx-4 bg-[var(--color-bg-elevated)] border-[var(--color-border-default)]">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 items-center">
            <AlertCircle className="h-8 w-8 text-[var(--color-error-text)]" aria-hidden="true" />
            <h1 data-testid="404-heading" className="text-2xl font-bold text-[var(--color-text-primary)]">404 Page Not Found</h1>
          </div>

          <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
            The page you&apos;re looking for doesn&apos;t exist.
          </p>

          <form onSubmit={handleSearch} className="mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-tertiary)]" />
              <Input
                ref={inputRef}
                type="search"
                placeholder="Search pages..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 pr-4 bg-[var(--color-bg-base)] border-[var(--color-border-default)] text-[16px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)]"
                aria-label="Search for a page"
              />
            </div>
          </form>

          <div className="mt-6">
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Quick Links</h2>
            <div className="grid grid-cols-2 gap-2">
              {filteredLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand)] hover:bg-[var(--color-bg-base)] rounded-md transition-colors"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {link.label}
                  </Link>
                );
              })}
            </div>
            {hasQuery && filteredLinks.length === 0 && (
              <p className="mt-3 text-sm text-[var(--color-text-tertiary)] text-center">
                No pages match your search
              </p>
            )}
          </div>

          {hasQuery && (
            <p className="mt-4 text-xs text-[var(--color-text-tertiary)] flex items-center justify-center gap-1">
              Press Enter to search from home
              <ArrowRight className="h-3 w-3" />
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
