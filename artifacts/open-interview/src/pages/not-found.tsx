import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div data-testid="404-page" className="min-h-screen w-full flex items-center justify-center bg-[var(--color-bg-base)]">
      <Card className="w-full max-w-md mx-4 bg-[var(--color-bg-elevated)] border-[var(--color-border-default)]">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-[var(--color-error-text)]" aria-hidden="true" />
            <h1 data-testid="404-heading" className="text-2xl font-bold text-[var(--color-text-primary)]">404 Page Not Found</h1>
          </div>

          <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
            Did you forget to add the page to the router?
          </p>

          <Link href="/">
            <button className="mt-6 inline-flex items-center gap-2 text-[var(--color-brand)] hover:text-[var(--color-brand-hover)] transition-colors bg-transparent border-none p-0 cursor-pointer">
              <Home className="h-4 w-4" aria-hidden="true" />
              Go Home
            </button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
