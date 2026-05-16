import { Link, useLocation } from "wouter";
import { Fuel, Users, History } from "lucide-react";
import { FuelSplitLogo } from "./logo";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const tabs = [
    { href: "/", label: "Tank", icon: Fuel, testId: "tab-home" },
    { href: "/people", label: "People", icon: Users, testId: "tab-people" },
    { href: "/history", label: "History", icon: History, testId: "tab-history" },
  ] as const;

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto max-w-md flex items-center gap-2 px-4 h-14">
          <span className="text-primary">
            <FuelSplitLogo />
          </span>
          <span className="text-base font-semibold tracking-tight">
            FuelSplit
          </span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-md px-4 pb-28 pt-4">
        {children}
      </main>

      <nav
        className="fixed bottom-0 inset-x-0 z-20 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
        aria-label="Primary"
      >
        <div className="mx-auto max-w-md grid grid-cols-3">
          {tabs.map((t) => {
            const active = isActive(t.href);
            const Icon = t.icon;
            return (
              <Link
                key={t.href}
                href={t.href}
                data-testid={t.testId}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-3 min-h-[56px] text-[11px] font-medium tracking-wide uppercase hover-elevate active-elevate-2",
                  active
                    ? "text-primary"
                    : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
