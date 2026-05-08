import { Link, useLocation } from "wouter";
import { Search, ChevronLeft, ChevronRight, Sun, Moon } from "lucide-react";
import { useUIStore } from "../../store/ui.store";
import { Button } from "@/components/ui/button";
import { NAV_ITEMS, SECONDARY_NAV } from "../../lib/constants";


const MAX_CACHE_SIZE = 20;

const routeImports: Record<string, () => Promise<{ default: unknown }>> = {
  "/": () => import("@/pages/home").then(m => ({ default: m.HomePage })),
  "/practice": () => import("@/pages/practice").then(m => ({ default: m.PracticePage })),
  "/channels": () => import("@/pages/channels").then(m => ({ default: m.ChannelsPage })),
  "/channels/:id": () => import("@/pages/channel-detail").then(m => ({ default: m.ChannelDetailPage })),
  "/learn": () => import("@/pages/learn").then(m => ({ default: m.LearnPage })),
  "/learn/paths/:id": () => import("@/pages/learning-path").then(m => ({ default: m.LearningPathPage })),
  "/learn/certs/:id": () => import("@/pages/certification").then(m => ({ default: m.CertificationPage })),
  "/flashcards": () => import("@/pages/flashcards").then(m => ({ default: m.FlashcardsPage })),
  "/blog": () => import("@/pages/blog").then(m => ({ default: m.BlogPage })),
  "/blog/:slug": () => import("@/pages/blog-post").then(m => ({ default: m.BlogPostPage })),
  "/profile": () => import("@/pages/profile").then(m => ({ default: m.ProfilePage })),
  "/history": () => import("@/pages/history").then(m => ({ default: m.HistoryPage })),
  "/bookmarks": () => import("@/pages/bookmarks").then(m => ({ default: m.BookmarksPage })),
};

const preloadCache = new Map<string, Promise<{ default: unknown }>>();

function prefetchRoute(href: string) {
  if (preloadCache.has(href)) return;
  const importFn = routeImports[href];
  if (!importFn) return;
  if (preloadCache.size >= MAX_CACHE_SIZE) {
    const iterator = preloadCache.keys();
    const firstKey = iterator.next().value;
    if (firstKey !== undefined) preloadCache.delete(firstKey);
  }
  preloadCache.set(href, importFn());
}

export function Sidebar() {
  const [location] = useLocation();
  const { theme, sidebarCollapsed, toggleSidebar, toggleTheme, openSearch } = useUIStore();

  return (
    <aside
      className={`hidden md:flex flex-col border-r border-[var(--color-border-default)] bg-[var(--color-bg-base)] h-screen overflow-hidden transition-[width] duration-300 ease-in-out ${
        sidebarCollapsed ? "w-[64px]" : "w-60"
      }`}
    >
      <div className={`flex items-center p-4 border-b border-[var(--color-border-default)] h-16 ${
        sidebarCollapsed ? 'justify-center' : ''
      }`}>
        <span className={`overflow-hidden transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'max-w-0 opacity-0' : 'max-w-40 opacity-100'
        }`}>
          <span className="font-bold text-[var(--color-text-primary)] text-lg tracking-tight whitespace-nowrap">OpenInterview</span>
        </span>
        <span className={`overflow-hidden transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'max-w-16 opacity-100' : 'max-w-0 opacity-0'
        }`}>
          <span className="font-bold text-[var(--color-brand)] text-xl whitespace-nowrap">OI</span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-1 px-2">
        <Button
            variant="outline"
            className={`justify-start border-[var(--color-border-default)] text-[var(--color-text-secondary)] mb-4 px-3 ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            onClick={openSearch}
            aria-label={sidebarCollapsed ? "Open search" : "Search channels and questions"}
        >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={`overflow-hidden transition-all duration-300 ease-in-out flex items-center ${
              sidebarCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-40 opacity-100 ml-2'
            }`}>
                <span className="flex-1 text-left whitespace-nowrap mr-2">Search...</span>
                <span className="text-[10px] font-mono bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)] shrink-0">⌘K</span>
            </span>
        </Button>

        <nav aria-label="Main navigation" className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || location.startsWith(item.href + "/");

          return (
            <Link key={item.href} href={item.href}>
              <div
                data-nav={item.label.toLowerCase()}
                data-testid={`sidebar-nav-${item.label.toLowerCase()}`}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center rounded-md px-3 py-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--color-bg-base)] ${
                  isActive
                    ? "bg-[var(--color-brand-subtle)] text-[var(--color-brand)] border-l-2 border-[var(--color-brand)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)] border-l-2 border-transparent"
                } ${sidebarCollapsed ? 'justify-center' : ''}`}
                title={sidebarCollapsed ? item.label : undefined}
                onMouseEnter={() => prefetchRoute(item.href)}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  sidebarCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-40 opacity-100 ml-3'
                }`}>
                  <span className="font-medium text-sm whitespace-nowrap">{item.label}</span>
                </span>
              </div>
            </Link>
          );
        })}
        </nav>

        <div className={`my-4 border-t border-[var(--color-border-default)] transition-all duration-300 ease-in-out ${sidebarCollapsed ? 'mx-2' : 'mx-4'}`} />

        <nav aria-label="Account navigation" className="flex flex-col gap-1">
        {SECONDARY_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;

          return (
            <Link key={item.href} href={item.href}>
              <div
                data-nav={item.label.toLowerCase()}
                data-testid={`sidebar-nav-${item.label.toLowerCase()}`}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center rounded-md px-3 py-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--color-bg-base)] ${
                  isActive
                    ? "bg-[var(--color-brand-subtle)] text-[var(--color-brand)] border-l-2 border-[var(--color-brand)]"
                    : "text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)] border-l-2 border-transparent"
                } ${sidebarCollapsed ? 'justify-center' : ''}`}
                title={sidebarCollapsed ? item.label : undefined}
                onMouseEnter={() => prefetchRoute(item.href)}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  sidebarCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-40 opacity-100 ml-3'
                }`}>
                  <span className="font-medium text-sm whitespace-nowrap">{item.label}</span>
                </span>
              </div>
            </Link>
          );
        })}
        </nav>
      </div>

      <div className="p-3 border-t border-[var(--color-border-default)] flex flex-col gap-1">
        <Button
            variant="ghost"
            className={`w-full text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] ${
              sidebarCollapsed ? 'justify-center' : 'justify-start'
            }`}
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
            {theme === "dark" ? <Sun className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Moon className="h-5 w-5 shrink-0" aria-hidden="true" />}
            <span className={`overflow-hidden transition-all duration-300 ease-in-out ${
              sidebarCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-40 opacity-100 ml-2'
            }`}>
              <span className="text-sm font-medium whitespace-nowrap">Theme</span>
            </span>
        </Button>
        <Button
            variant="ghost"
            className={`w-full text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] ${
              sidebarCollapsed ? 'justify-center' : 'justify-start'
            }`}
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
            {sidebarCollapsed ? <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" /> : <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />}
            <span className={`overflow-hidden transition-all duration-300 ease-in-out ${
              sidebarCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-40 opacity-100 ml-2'
            }`}>
              <span className="text-sm font-medium whitespace-nowrap">Collapse</span>
            </span>
        </Button>
      </div>
    </aside>
  );
}
