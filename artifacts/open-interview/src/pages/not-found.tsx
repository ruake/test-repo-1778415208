import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home, BookOpen, MessageSquare, Layers, User } from "lucide-react";
import { Link } from "wouter";

const quickLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: MessageSquare },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/flashcards", label: "Flashcards", icon: Layers },
  { href: "/profile", label: "Profile", icon: User },
];

export default function NotFound() {
  return (
    <div data-testid="404-page" className="min-h-screen w-full flex items-center justify-center bg-[var(--color-bg-base)]">
      <Card className="w-full max-w-md mx-4 bg-[var(--color-bg-elevated)] border-[var(--color-border-default)]">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 items-center">
            <AlertCircle className="h-8 w-8 text-[var(--color-error-text)]" aria-hidden="true" />
            <h1 data-testid="404-heading" className="text-2xl font-bold text-[var(--color-text-primary)]">404 Page Not Found</h1>
          </div>

          <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
            The page you're looking for doesn't exist.
          </p>

          <div className="mt-6">
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Quick Links</h2>
            <div className="grid grid-cols-2 gap-2">
              {quickLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  <a className="inline-flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand)] hover:bg-[var(--color-bg-base)] rounded-md transition-colors">
                    <link.icon className="h-4 w-4" aria-hidden="true" />
                    {link.label}
                  </a>
                </Link>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
