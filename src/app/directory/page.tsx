"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Clock, Search } from "lucide-react";
import { formatIstDateTime, getIstWeekdayAndMinutes } from "@/adapters/clock";
import type { ServiceDeskInfo } from "@/domain/types";
import { SERVICE_DESKS } from "@/fixtures/services";
import { useAppState } from "@/state/store";

type CategoryFilter = "all" | "academic" | "financial" | "first_year" | "career" | "counselling";

function isDeskOpenNow(desk: ServiceDeskInfo, clockIso: string): boolean {
  const { weekday, minutes } = getIstWeekdayAndMinutes(clockIso);
  if (!desk.weekdaysOpen.includes(weekday)) {
    return false;
  }
  return minutes >= desk.openMinutesIst && minutes < desk.closeMinutesIst;
}

export default function DirectoryPage() {
  const { state } = useAppState();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [openOnly, setOpenOnly] = useState(false);

  const filteredDesks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERVICE_DESKS.filter((d) => {
      if (category !== "all" && d.category !== category) {
        return false;
      }
      if (openOnly && !isDeskOpenNow(d, state.clockIso)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        d.name.toLowerCase().includes(q) ||
        d.purpose.toLowerCase().includes(q) ||
        d.whatYouCanRequest.toLowerCase().includes(q)
      );
    });
  }, [query, category, openOnly, state.clockIso]);

  return (
    <div className="space-y-6">
      <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#006b5a]" aria-hidden="true" />
              <h1 className="text-3xl font-bold tracking-tight text-[#123b3b]">
                Campus resource directory
              </h1>
            </div>
            <p className="mt-1 text-base text-[#334b4a]">
              Fictional campus service hours evaluated in Asia/Kolkata from the simulated clock (
              {formatIstDateTime(state.clockIso)}).
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <label htmlFor="dir-search" className="sr-only">
              Search services
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#334b4a]"
              aria-hidden="true"
            />
            <input
              id="dir-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search desks, orientation, lab, financial..."
              className="min-h-[44px] w-full rounded-[10px] border border-[#bfd0cb] bg-white pl-9 pr-3 py-2 text-sm text-[#123b3b]"
            />
          </div>

          <select
            aria-label="Filter by support category"
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryFilter)}
            className="min-h-[44px] rounded-[10px] border border-[#bfd0cb] bg-white px-3 py-2 text-sm text-[#123b3b]"
          >
            <option value="all">All categories</option>
            <option value="academic">Academic</option>
            <option value="financial">Financial</option>
            <option value="first_year">First-year</option>
            <option value="career">Career</option>
            <option value="counselling">Counselling</option>
          </select>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-[#bfd0cb] bg-[#f6f8f7] px-3.5 py-2 text-sm font-medium text-[#123b3b]">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="h-4 w-4 accent-[#006b5a]"
            />
            Open now only
          </label>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredDesks.map((desk) => {
          const openNow = isDeskOpenNow(desk, state.clockIso);
          return (
            <article
              key={desk.id}
              className="rounded-[14px] border border-[#d5e0dd] bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-lg font-bold text-[#123b3b]">{desk.name}</h2>
                <span
                  className={
                    openNow
                      ? "rounded-full border border-[#bfe0d6] bg-[#e1f4ec] px-2.5 py-0.5 text-xs font-semibold text-[#123b3b]"
                      : "rounded-full border border-[#d5e0dd] bg-[#f6f8f7] px-2.5 py-0.5 text-xs font-semibold text-[#334b4a]"
                  }
                >
                  {openNow ? "Open now" : "Closed right now"}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-[#334b4a]">{desk.purpose}</p>
              <div className="mt-3 space-y-1 text-xs text-[#334b4a]">
                <p className="flex items-center gap-1.5 font-medium text-[#123b3b]">
                  <Clock className="h-3.5 w-3.5 text-[#006b5a]" aria-hidden="true" />
                  {desk.hoursLabel} · {desk.locationLabel}
                </p>
                <p>
                  <strong>Out-of-hours guidance:</strong> {desk.outOfHoursGuidance}
                </p>
                <p>{desk.fictionalResponseTarget}</p>
              </div>
              <div className="mt-4">
                <Link
                  href="/support"
                  className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#006b5a] bg-white px-4 py-2 text-xs font-semibold text-[#006b5a] hover:bg-[#e1f4ec]"
                >
                  Request via Find support
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {filteredDesks.length === 0 && (
        <section className="rounded-[14px] border border-[#d5e0dd] bg-white p-6 text-sm text-[#334b4a]">
          No campus desks matched your current filter. Clear the search or turn off &ldquo;Open now
          only&rdquo; to see out-of-hours guidance.
        </section>
      )}
    </div>
  );
}
