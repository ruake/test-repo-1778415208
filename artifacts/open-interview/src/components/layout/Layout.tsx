import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { SearchCommand } from "./SearchCommand";
import { XPToast } from "../domain/XPToast";
import { useGlobalKeyboardShortcuts } from "../../hooks/use-keyboard-shortcuts";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  useGlobalKeyboardShortcuts();

  return (
    <div className="flex h-screen bg-[var(--color-bg-base)] text-[var(--color-text-primary)] overflow-hidden font-sans selection:bg-[var(--color-brand-subtle)] selection:text-[var(--color-brand)]">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto relative pb-16 md:pb-0 scroll-smooth">
        {children}
      </main>
      <MobileNav />
      <SearchCommand />
      <XPToast />
    </div>
  );
}