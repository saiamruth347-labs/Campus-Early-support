"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  Home,
  Lock,
  Menu,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { formatIstDateTime } from "@/adapters/clock";
import { useAppState } from "@/state/store";
import { PresenterMenu } from "./PresenterMenu";

const STUDENT_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/check-in", label: "Check-in", icon: ClipboardCheck },
  { href: "/support", label: "Find support", icon: FileCheck2 },
  { href: "/requests", label: "My requests", icon: FileCheck2 },
  { href: "/directory", label: "Directory", icon: BookOpen },
  { href: "/privacy", label: "Privacy", icon: Lock },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, activeStudent, togglePresenterMode, liveAnnouncement } = useAppState();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStaffRole = state.activeRole !== "student";

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f8f7] text-[#334b4a]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-[#006b5a] focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <div aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      <header className="no-print border-b border-[#d5e0dd] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[#d5e0dd] text-[#123b3b] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={isStaffRole ? "/staff" : "/"}
                  className="text-lg font-bold tracking-tight text-[#123b3b] hover:text-[#006b5a]"
                >
                  Campus Early Support
                </Link>
                <span className="rounded-full border border-[#b9d0c9] bg-[#e1f4ec] px-2.5 py-0.5 text-xs font-semibold text-[#123b3b]">
                  Synthetic demo
                </span>
              </div>
              <p className="text-xs text-[#334b4a]">Choose the help you need.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden rounded-[10px] border border-[#d5e0dd] bg-[#f6f8f7] px-3 py-1.5 text-xs font-medium text-[#334b4a] sm:inline-block">
              {formatIstDateTime(state.clockIso)}
            </span>
            <button
              type="button"
              onClick={() => togglePresenterMode()}
              aria-expanded={state.presenterMode}
              className="min-h-[44px] rounded-[10px] border border-[#d5e0dd] bg-white px-3 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="h-4 w-4 text-[#006b5a]" aria-hidden="true" />
                Presenter
              </span>
            </button>
            <Link
              href="/urgent"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2 text-sm font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              Urgent help
            </Link>
          </div>
        </div>
      </header>

      <PresenterMenu />

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 lg:flex-row">
        <nav
          aria-label="Primary portal navigation"
          className={`${
            mobileMenuOpen ? "block" : "hidden"
          } no-print w-full shrink-0 lg:block lg:w-56`}
        >
          <div className="rounded-[14px] border border-[#d5e0dd] bg-white p-3">
            <div className="mb-3 rounded-[10px] bg-[#f6f8f7] px-3 py-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#334b4a]">
                Active view
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#123b3b]">
                {isStaffRole
                  ? state.activeRole.replace(/_/g, " ")
                  : `${activeStudent.displayName} (${activeStudent.referenceCode})`}
              </p>
            </div>

            {!isStaffRole ? (
              <ul className="space-y-1">
                {STUDENT_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={
                          active
                            ? "flex min-h-[44px] items-center gap-2.5 rounded-[10px] bg-[#e1f4ec] px-3 py-2 text-sm font-semibold text-[#123b3b]"
                            : "flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-medium text-[#334b4a] hover:bg-[#f6f8f7]"
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#006b5a]" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/staff"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={pathname === "/staff" ? "page" : undefined}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-[10px] bg-[#e1f4ec] px-3 py-2 text-sm font-semibold text-[#123b3b]"
                  >
                    <Users className="h-4 w-4 shrink-0 text-[#006b5a]" aria-hidden="true" />
                    Role workspace
                  </Link>
                </li>
                <li>
                  <Link
                    href="/directory"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={pathname === "/directory" ? "page" : undefined}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-medium text-[#334b4a] hover:bg-[#f6f8f7]"
                  >
                    <BookOpen className="h-4 w-4 shrink-0 text-[#006b5a]" aria-hidden="true" />
                    Resource directory
                  </Link>
                </li>
              </ul>
            )}

            <div className="mt-4 border-t border-[#d5e0dd] pt-3">
              <Link
                href="/urgent"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-2 rounded-[10px] px-3 py-2 text-sm font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Urgent help
              </Link>
            </div>
          </div>
        </nav>

        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      <footer className="no-print border-t border-[#d5e0dd] bg-white px-4 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs text-[#334b4a]">
          <span>Team 113 · Prototype</span>
          <span>
            Simulated university support portal · Synthetic data only · No external connections
          </span>
        </div>
      </footer>
    </div>
  );
}
