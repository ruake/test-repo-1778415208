import { Link, useLocation } from "wouter";
import { MOBILE_NAV_ITEMS } from "../../lib/constants";

export function MobileNav() {
  const [location] = useLocation();

  return (
    <nav aria-label="Main navigation" className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[var(--color-bg-elevated)] border-t border-[var(--color-border-default)] z-50 flex items-center justify-around px-2 pb-safe">
      {MOBILE_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = item.href === "/" ? location === "/" || location === "" : location === item.href || location.startsWith(item.href + "/");

        return (
          <Link
            key={item.href}
            href={item.href}
            data-nav={item.label.toLowerCase()}
            data-testid={`mobile-nav-${item.label.toLowerCase()}`}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center w-16 h-full gap-1 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)] ${
              isActive ? "text-[var(--color-brand)]" : "text-[var(--color-text-tertiary)]"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}