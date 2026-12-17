"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Settings,
  Sun,
  Target,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: CreditCard },
  { href: "/budgets", label: "Budgets", icon: PiggyBank },
  { href: "/categories", label: "Categories", icon: FolderKanban },
  { href: "/goals", label: "Savings Goals", icon: Target },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, resolvedTheme, toggleQuickTheme, logout } = useAuth();
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const mobileOpen = mobileMenuPath === pathname;

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, router, user]);

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    router.replace("/login");
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#F47C6A] border-t-transparent" />
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)]">
      {/* Top Plum Navigation Bar matching Google Stitch header */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 rounded-2xl bg-[var(--bg-header)] px-4 py-2.5 text-white shadow-lg ring-1 ring-white/10">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15 lg:hidden"
              onClick={() =>
                setMobileMenuPath((prev) => (prev === pathname ? null : pathname))
              }
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href="/dashboard" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#F47C6A] via-[#F59E0B] to-[#34D399] shadow-sm">
                <span className="h-3.5 w-3.5 rotate-45 rounded-xs bg-white/90" />
              </span>
              <span className="text-sm font-semibold tracking-tight sm:text-base">
                Personal Finance
              </span>
            </Link>
          </div>

          {/* Desktop Pill Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1 rounded-full bg-black/20 p-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuPath(null)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                    active
                      ? "bg-[#F47C6A] text-white shadow-sm"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Theme Toggle, User, Logout */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/settings"
              className="hidden items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 hover:bg-white/15 sm:inline-flex"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F47C6A] text-[10px] font-bold text-white">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[120px] truncate">{user.name}</span>
            </Link>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="h-9 rounded-xl bg-white/10 px-3 text-xs text-white/85 hover:bg-red-500/80 hover:text-white"
              aria-label="Logout"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen ? (
          <nav
            aria-label="Mobile Navigation"
            className="mx-auto mt-2 max-w-[1440px] rounded-2xl bg-[var(--bg-header)] p-3 text-white shadow-xl ring-1 ring-white/10 lg:hidden"
          >
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors",
                      active
                        ? "bg-[#F47C6A] text-white"
                        : "bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  );
}
