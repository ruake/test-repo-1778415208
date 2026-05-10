import { ReactNode, lazy } from "react";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { SearchCommand } from "./SearchCommand";
import { OfflineBanner } from "./OfflineBanner";
import { useGlobalKeyboardShortcuts } from "../../hooks/use-keyboard-shortcuts";

const XPToast = lazy(() => import("../domain/XPToast").then(m => ({ default: m.XPToast })));

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  useGlobalKeyboardShortcuts();

  return (
    <div className="flex h-screen bg-[var(--color-bg-base)] text-[var(--color-text-primary)] overflow-hidden font-sans selection:bg-[var(--color-brand-subtle)] selection:text-[var(--color-brand)]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[var(--color-brand)] focus:text-white focus:rounded-md focus:shadow-lg">
        Skip to main content
      </a>
      <Sidebar />
      <main id="main-content" className="flex-1 flex flex-col min-w-0 overflow-y-auto relative pb-16 md:pb-0 scroll-smooth focus:outline-none" tabIndex={-1}>
        <OfflineBanner />
        {children}
      </main>
      <MobileNav />
      <SearchCommand />
      <XPToast />
    </div>
  );
}