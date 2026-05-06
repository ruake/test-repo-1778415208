import { Link, useLocation } from "wouter";
import { Home, Play, Layers, BookOpen, User } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: Play },
  { href: "/channels", label: "Channels", icon: Layers },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/profile", label: "Profile", icon: User },
];

export function MobileNav() {
  const [location] = useLocation();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[var(--color-bg-elevated)] border-t border-[var(--color-border-default)] z-50 flex items-center justify-around px-2 pb-safe">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));

        return (
          <Link key={item.href} href={item.href}>
            <div
              data-nav={item.label.toLowerCase()}
              data-testid={`mobile-nav-${item.label.toLowerCase()}`}
              className={`flex flex-col items-center justify-center w-16 h-full gap-1 cursor-pointer transition-colors ${
                isActive ? "text-[var(--color-brand)]" : "text-[var(--color-text-tertiary)]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </div>
          </Link>
        );
      })}
    </nav>
  );
}