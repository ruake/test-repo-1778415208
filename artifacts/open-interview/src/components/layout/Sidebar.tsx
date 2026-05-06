import { Link, useLocation } from "wouter";
import { Home, Play, Layers, BookOpen, Library, Edit3, User, History, Bookmark, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useUIStore } from "../../store/ui.store";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: Play },
  { href: "/channels", label: "Channels", icon: Layers },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/flashcards", label: "Flashcards", icon: Library },
  { href: "/blog", label: "Blog", icon: Edit3 },
];

const SECONDARY_NAV = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/history", label: "History", icon: History },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
];

export function Sidebar() {
  const [location] = useLocation();
  const { sidebarCollapsed, toggleSidebar, openSearch } = useUIStore();

  return (
    <aside 
      className={`hidden md:flex flex-col border-r border-[var(--color-border-default)] bg-[var(--color-bg-base)] h-screen transition-all duration-300 ${
        sidebarCollapsed ? "w-[64px]" : "w-60"
      }`}
    >
      <div className={`p-4 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} border-b border-[var(--color-border-default)] h-16`}>
        {!sidebarCollapsed && <span className="font-bold text-[var(--color-text-primary)] text-lg tracking-tight">OpenInterview</span>}
        {sidebarCollapsed && <span className="font-bold text-[var(--color-brand)] text-xl">OI</span>}
      </div>

      <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-1 px-2">
        <Button 
            variant="outline" 
            className={`justify-start border-[var(--color-border-default)] text-[var(--color-text-secondary)] mb-4 ${sidebarCollapsed ? 'px-0 justify-center' : 'px-3'}`}
            onClick={openSearch}
        >
            <Search className="h-4 w-4" />
            {!sidebarCollapsed && (
                <>
                    <span className="ml-2 flex-1 text-left">Search...</span>
                    <span className="text-[10px] font-mono bg-[var(--color-bg-subtle)] px-1.5 py-0.5 rounded border border-[var(--color-border-default)]">⌘K</span>
                </>
            )}
        </Button>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));

          return (
            <Link key={item.href} href={item.href}>
              <div
                data-nav={item.label.toLowerCase()}
                data-testid={`sidebar-nav-${item.label.toLowerCase()}`}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-md px-3 py-2 cursor-pointer transition-colors ${
                  isActive
                    ? "bg-[var(--color-brand-subtle)] text-[var(--color-brand)] border-l-2 border-[var(--color-brand)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)] border-l-2 border-transparent"
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5" />
                {!sidebarCollapsed && <span className="font-medium text-sm">{item.label}</span>}
              </div>
            </Link>
          );
        })}

        <div className={`my-4 border-t border-[var(--color-border-default)] ${sidebarCollapsed ? 'mx-2' : 'mx-4'}`} />

        {SECONDARY_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;

          return (
            <Link key={item.href} href={item.href}>
              <div
                data-nav={item.label.toLowerCase()}
                data-testid={`sidebar-nav-${item.label.toLowerCase()}`}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-md px-3 py-2 cursor-pointer transition-colors ${
                  isActive
                    ? "bg-[var(--color-brand-subtle)] text-[var(--color-brand)] border-l-2 border-[var(--color-brand)]"
                    : "text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)] border-l-2 border-transparent"
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4" />
                {!sidebarCollapsed && <span className="font-medium text-sm">{item.label}</span>}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="p-3 border-t border-[var(--color-border-default)]">
        <Button 
            variant="ghost" 
            size="icon" 
            className="w-full text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
            onClick={toggleSidebar}
        >
            {sidebarCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </Button>
      </div>
    </aside>
  );
}