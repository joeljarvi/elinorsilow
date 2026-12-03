"use client";

import { useWorks } from "@/context/WorksContext";
import { useExhibitions } from "@/context/ExhibitionsContext";
import { useIndex } from "@/context/IndexContext";
import { useState } from "react";

// The active filters (category, year, size, search), fixed at the top right
// (desktop), styled like Menu: "Filter : " then the category (clicking it cycles to the
// next) and each other active filter as a button (clicking one clears it).

// The category toggle's steps, in order (each click moves to the next).
// Works: only the categories that have at least one work on the site show
// (e.g. Drawings / Textiles appear by themselves once one is added).
const WORK_CATEGORY_STEPS = [
  { value: "all", label: "All" },
  { value: "painting", label: "Paintings" },
  { value: "drawing", label: "Drawings" },
  { value: "sculpture", label: "Sculptures" },
  { value: "textile", label: "Textiles" },
] as const;
// Exhibitions: likewise only the types that have at least one exhibition
// (e.g. Duo appears once there's a duo exhibition).
const EX_CATEGORY_STEPS = [
  { value: "all", label: "All" },
  { value: "solo", label: "Solo", type: "Solo" },
  { value: "duo", label: "Duo", type: "Duo" },
  { value: "group", label: "Group", type: "Group" },
] as const;

export default function ActiveFilters({
  className = "",
  compact = false,
  allAsFilter = false,
  dimWhenInactive = false,
}: {
  className?: string;
  // Mobile (the nav bar): no "Filter" label — just "Filter" while the
  // category is All, else ": Paintings" etc.
  compact?: boolean;
  // The nav's filter: "Filter" opens it ("Filter : All"), clicking the
  // category cycles through them (All → Paintings → …), clicking "Filter"
  // again closes it.
  allAsFilter?: boolean;
  // Grey (neutral-400) while no filter is active (category All, nothing
  // else set).
  dimWhenInactive?: boolean;
}) {
  const {
    mode,
    yearFilter,
    setYearFilter,
    sizeFilter,
    setSizeFilter,
    search,
    setSearch,
  } = useIndex();
  const { categoryFilter, setCategoryFilter, allWorks } = useWorks();
  const { exCat, setExCat, exhibitions: allExhibitions } = useExhibitions();
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const exhibitions = mode === "exhibitions";
  // The category: a toggle — all → each main category in turn → all.
  const workCategories = new Set(allWorks.map((w) => w.acf.category));
  const steps: readonly { value: string; label: string }[] = exhibitions
    ? EX_CATEGORY_STEPS.filter(
        (st) =>
          st.value === "all" ||
          allExhibitions.some((e) => e.acf.exhibition_type === st.type),
      )
    : WORK_CATEGORY_STEPS.filter(
        (st) => st.value === "all" || workCategories.has(st.value),
      );
  const category = exhibitions ? exCat : categoryFilter;
  const stepIndex = Math.max(
    0,
    steps.findIndex((st) => st.value === category),
  );
  const setCategory = (v: string) =>
    exhibitions
      ? setExCat(v as typeof exCat)
      : setCategoryFilter(v as typeof categoryFilter);
  const nextCategory = () =>
    setCategory(steps[(stepIndex + 1) % steps.length].value);
  // The other active filters (year, size, search): each a button that
  // clears it.
  const filters = [
    yearFilter !== "all" && {
      key: "year",
      label: yearFilter,
      clear: () => setYearFilter("all"),
    },
    !exhibitions &&
      sizeFilter !== "all" && {
        key: "size",
        label: cap(sizeFilter),
        clear: () => setSizeFilter("all"),
      },
    search.trim() && {
      key: "search",
      label: `"${search.trim()}"`,
      clear: () => setSearch(""),
    },
  ].filter((f): f is { key: string; label: string; clear: () => void } =>
    Boolean(f),
  );
  // The nav's filter, open / closed.
  const [open, setOpen] = useState(false);
  const active = stepIndex !== 0 || filters.length > 0;
  if (allAsFilter)
    return (
      <div
        className={`flex-wrap items-baseline justify-end gap-x-6 normal-case ${dimWhenInactive && !open && !active ? "text-neutral-300" : ""} ${className}`}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="cursor-pointer"
        >
          Filter
        </button>
        {open && (
          <>
            <span>:</span>
            <button
              type="button"
              onClick={nextCategory}
              aria-label="Next category"
              className="cursor-pointer"
            >
              {steps[stepIndex].label}
            </button>
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={f.clear}
                aria-label={`Clear ${f.key} filter`}
                className="cursor-pointer hover:line-through"
              >
                {f.label}
              </button>
            ))}
          </>
        )}
      </div>
    );
  return (
    <div
      className={`flex-wrap items-baseline justify-end gap-x-3 normal-case ${dimWhenInactive && stepIndex === 0 && filters.length === 0 ? "text-neutral-300" : ""} ${className}`}
    >
      {compact && stepIndex === 0 ? (
        // Compact, category All: just "Filter" (clicking cycles on).
        <button
          type="button"
          onClick={nextCategory}
          aria-label="Next category"
          className="cursor-pointer"
        >
          Filter
        </button>
      ) : (
        <>
          {!compact && <span>Filter</span>}
          <span>:</span>
          <button
            type="button"
            onClick={nextCategory}
            aria-label="Next category"
            className="cursor-pointer hover:underline"
          >
            {steps[stepIndex].label}
          </button>
        </>
      )}
      {filters.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={f.clear}
          aria-label={`Clear ${f.key} filter`}
          className="cursor-pointer hover:line-through"
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
