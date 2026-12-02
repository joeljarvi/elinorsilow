"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useUI, navReveal } from "@/context/UIContext";
import {
  useIndex,
  isIndexPath,
  type HomeView,
  type WorksLayout,
} from "@/context/IndexContext";
import FilterSettings from "./FilterMenu";
import ActiveFilters from "./ActiveFilters";
import ShareButton from "./ShareButton";
import { useRef } from "react";
import { useCssHeightVar } from "@/lib/useCssHeightVar";

const LAYOUT_LABEL: Record<WorksLayout, string> = {
  list: "List",
  image: "Image",
  grid: "Grid",
};

// The index section's views, in the menu.
export const VIEW_LINKS: { view: HomeView; label: string; href: string }[] = [
  { view: "works", label: "Works", href: "/works" },
  { view: "exhibitions", label: "Exhibitions", href: "/exhibitions" },
  { view: "info", label: "Info", href: "/info" },
];

export default function ESNav() {
  const {
    openDesktopNav: open,
    setOpenDesktopNav,
    filterOpen,
    setFilterOpen,
  } = useUI();
  const pathname = usePathname();
  const { mode, search, setSearch } = useIndex();
  const onIndex = isIndexPath(pathname);
  // List settings — shown with the works / exhibitions lists: the Filter menu
  // on desktop, S / M / L in the mobile menu.
  const showSizes = onIndex && mode !== "info";
  // Index (works and exhibitions). Off, the image feed; clicking it shows
  // the list — on works with List / Grid beside it to switch between the
  // index's two views (exhibitions: the list only).
  const { worksLayout, setWorksLayout } = useIndex();
  const indexOn = worksLayout !== "image";
  // Both views on works and exhibitions alike; Grid the default.
  const indexViews: WorksLayout[] = ["grid", "list"];
  const layoutButtons = (className: string) => (
    <span className={`items-baseline gap-x-6 normal-case ${className}`}>
      <button
        type="button"
        onClick={() => setWorksLayout(indexOn ? "image" : "grid")}
        aria-pressed={indexOn}
        // Grey until on.
        className={`cursor-pointer normal-case ${indexOn ? "" : "text-neutral-300"}`}
      >
        Index
      </button>
      {/* On: "Index : Grid List" — the current view dark, the other grey
          (Close: on the row below). */}
      {indexOn && (
        <>
          <span>:</span>
          {indexViews.map((v) => (
            <span key={v} className="contents">
              <button
                type="button"
                onClick={() => setWorksLayout(v)}
                aria-pressed={worksLayout === v}
                className={`cursor-pointer normal-case ${worksLayout === v ? "" : "text-neutral-300"}`}
              >
                {LAYOUT_LABEL[v]}
              </button>
            </span>
          ))}
        </>
      )}
    </span>
  );
  // The nav shows right away on every page (it used to fade in last on the
  // home and index pages).
  const navShown = true;
  // An exhibition's or a work's own page: BACK, to where the visitor came
  // from on the site (else the list it belongs to).
  const router = useRouter();
  const segments = pathname.split("/").filter(Boolean);
  const exhibitionPage = segments[0] === "exhibitions" && segments.length === 2;
  const workPage =
    segments.length === 1 &&
    !["works", "exhibitions", "info", "privacy-policy", "studio"].includes(
      segments[0],
    );
  // An exhibition's or a work's own page: no nav, Close at the top right.
  const showBack = exhibitionPage || workPage;
  const hideNav = showBack;
  // An exhibition's page: always the exhibitions list (Prev / Next step
  // between exhibitions, so history would just retrace them). A work's page:
  // where the visitor came from, else the works.
  // Close: always back to the list (not the browser history — after Prev /
  // Next that would only step to the previous work / exhibition).
  const goBack = () => router.push(exhibitionPage ? "/exhibitions" : "/works");
  const toggleOpen = () => {
    const next = !open;
    setOpenDesktopNav(next);
    if (next) setFilterOpen(false);
  };

  // Sanity Studio has its own UI — no site nav (or logo) on top of it.
  // The bar's height, as --nav-h (exhibition images fit between it and the
  // title block).
  const navRef = useRef<HTMLElement>(null);
  // The load reveal: the bar fades in last (after the images and title).
  useCssHeightVar(navRef, "--nav-h", !hideNav);

  if (pathname.startsWith("/studio")) return null;

  return (
    <>
      {/* Close (an exhibition's or a work's own page), fixed top right —
          the only nav there. */}
      {showBack && (
        // 48px in from the corner, on every screen: top right, except on a
        // work's page on mobile (bottom right, level with its title block).
        // A work's page: "Copy Link / Close" (copies the page's address).
        <div
          className={`fixed ${workPage ? "bottom-12 lg:bottom-auto lg:top-12" : "top-12"} right-12 z-80 flex items-baseline gap-x-3 font-gensco text-[18px] leading-tight text-neutral-800`}
        >
          {workPage && (
            <>
              <ShareButton />
              <span aria-hidden className="text-neutral-300">
                /
              </span>
            </>
          )}
          <button type="button" onClick={goBack} className="cursor-pointer">
            Close
          </button>
        </div>
      )}
      {/* The nav, a bar fixed across the bottom (mobile) / the top, at the
          left (desktop), on the page background:
          "Elinor Silow" (home) and Menu at the bottom left. Desktop: Menu opens
          to "Menu:" with Works, Exhibitions and Info beside it; mobile: it
          opens the overlay below. Stays above modals (z-80 > their z-70). */}
      <nav
        ref={navRef}
        className={`fixed inset-x-0 bottom-0 lg:bottom-auto lg:top-0 z-80 ${hideNav ? "hidden" : "flex"} items-end lg:items-start justify-between lg:justify-start gap-x-6 min-h-24 lg:min-h-0 lg:h-12 px-12 lg:px-6 pt-12 lg:pt-3 pb-12 lg:pb-0 bg-background lg:bg-transparent lg:pointer-events-none lg:[&>*]:pointer-events-auto ${navShown ? "" : "pointer-events-none"}`}
      >
        {/* A separator line along the top of the bar, mx-3 in from the
            edges. */}

        {/* Mobile: "Elinor Silow / Menu / Filter", centered, with "/"
            between (Index is in the menu overlay; desktop: Elinor Silow, Menu at the
            left and Index at the right, no slashes). */}
        <span className="flex flex-wrap items-baseline gap-x-6 lg:gap-x-4 font-gensco text-[18px] leading-tight whitespace-nowrap text-neutral-800">
          <Link
            href="/works"
            style={navReveal(navShown, 0).style}
            // Mobile, menu open: grey (only Menu is dark then). Desktop:
            // in the top-right line instead.
            className={`lg:hidden ${open ? "max-lg:text-neutral-300" : ""} ${navReveal(navShown, 0).className}`}
          >
            Elinor Silow
          </Link>
          {/* Menu (and, open, ": Works Exhibitions Info" on desktop),
              normal case — next to the logo. Mobile: it opens the overlay. */}
          <span className="flex font-gensco font-normal text-[18px]  items-baseline gap-x-3 justify-between normal-case lg:justify-start">
            <button
              type="button"
              style={navReveal(navShown, 1).style}
              // Grey until open.
              // Mobile only (desktop: the links show all the time).
              className={`inline-flex lg:hidden items-baseline gap-x-3 cursor-pointer normal-case ${open ? "" : "text-neutral-300"} ${navReveal(navShown, 1).className}`}
              onClick={toggleOpen}
              aria-expanded={open}
            >
              {/* Mobile, open: "Menu : Close" (as "Filter : All"). */}
              <span>Menu</span>
              {open && (
                <>
                  <span className="lg:hidden">:</span>
                  {/* Grey: the action (Menu, the open state, is dark). */}
                  <span className="lg:hidden text-neutral-300">Close</span>
                </>
              )}
            </button>
          </span>
        </span>
        {/* The works / exhibitions lists: Filter (opens the Filter overlay;
            the button stays above it to close it) — at the right, on the
            same baseline as the name and Menu. Mobile: just Filter (search
            and Vertical / Grid are in the Filter menu there). */}
        {/* Right side (works / exhibitions): search, List / Image and
            Filter. */}
        <div className="flex items-baseline gap-x-6 lg:gap-x-3 font-gensco text-[18px] font-normal leading-tight whitespace-nowrap text-neutral-800">
          {showSizes && (
            <>
              {/* Search (the shared index search: filters the list) —
                hidden for now, mobile and desktop. */}
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                aria-label={`Search ${mode}`}
                style={navReveal(navShown, 2).style}
                className={`hidden w-32 p-0 border-0 bg-transparent outline-none normal-case placeholder:text-neutral-300 ${navReveal(navShown, 2).className}`}
              />
              {/* Mobile, Index open: "/ List / Grid / Close Index" after Menu
                  (exhibitions: "/ Close Index") — the current view dark, the
                  rest grey; tapping one also closes the menu. */}
              {indexOn && (
                <span
                  className="contents"
                  onClick={() => open && setOpenDesktopNav(false)}
                >
                  {indexViews.map((v) => (
                    <span key={v} className="contents">
                      <button
                        type="button"
                        onClick={() => setWorksLayout(v)}
                        aria-pressed={worksLayout === v}
                        className={`lg:hidden cursor-pointer ${worksLayout === v && !open ? "" : "text-neutral-300"}`}
                      >
                        {LAYOUT_LABEL[v]}
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => setWorksLayout("image")}
                    className="lg:hidden cursor-pointer text-neutral-300"
                  >
                    Close Index
                  </button>
                </span>
              )}
              {/* Mobile: the filter after Menu ("Elinor Silow / Menu /
                  Filter") — with the image feed only; grey until a filter
                  is set, and while the menu is open (desktop: top right of
                  the feed). */}
              {!indexOn && (
                <>
                  {/* Tapping it while the menu is open also closes the menu
                      (the tap still moves to the next category). */}
                  <span
                    className="contents"
                    onClick={() => open && setOpenDesktopNav(false)}
                  >
                    <ActiveFilters
                      allAsFilter
                      dimWhenInactive
                      className={`flex lg:hidden ${open ? "text-neutral-300!" : ""} ${navReveal(navShown, 4).className}`}
                    />
                  </span>
                </>
              )}
            </>
          )}
          {/* Mobile, Info page only: Instagram, at the end of the bar. */}
          {pathname === "/info" && (
            <a
              href="https://www.instagram.com/elinorsilow"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="lg:hidden normal-case text-neutral-300"
            >
              IG
            </a>
          )}
          {showSizes && (
            <button
              type="button"
              aria-expanded={filterOpen}
              data-filter-toggle
              onClick={() => {
                setFilterOpen(!filterOpen);
                // Mobile: the menu closes (desktop keeps it open).
                if (!window.matchMedia("(min-width: 1024px)").matches)
                  setOpenDesktopNav(false);
              }}
              style={navReveal(navShown, 2).style}
              // Hidden for now: the category is toggled from the list's
              // heading instead.
              className={`hidden cursor-pointer   ${navReveal(navShown, 2).className}`}
            >
              {filterOpen ? "Filter-" : "Filter+"}
            </button>
          )}
        </div>
      </nav>
      {/* Mobile: Menu opens a full-screen overlay (page background, under the
          bar so Menu stays on top to close it) with Works, Exhibitions and
          Info stacked, then Email — above the bar (pb-15: its h-12 plus
          pb-3), which would cover the last line; picking a link closes it. */}
      {open && !hideNav && (
        <nav className="lg:hidden fixed  bottom-0 left-0 z-[75] flex flex-col items-start justify-between gap-y-0 px-12 pt-12 pb-[calc(var(--nav-h,3.5rem)+1.5rem)] bg-background font-gensco text-[36px] leading-none text-neutral-800 w-full h-full">
          <div className="flex flex-col gap-y-1.5 w-full">
            <div className="flex justify-between w-full text-[18px]">
              <span>Email</span> <span>:</span>
              <a href="mailto:elinor.silow@gmail.com">elinor.silow@gmail.com</a>
            </div>
            <div className="flex justify-between w-full text-[18px]">
              <span>Instagram</span>
              <span>:</span>
              <a
                href="https://www.instagram.com/elinorsilow"
                target="_blank"
                rel="noopener noreferrer"
              >
                @elinorsilow
              </a>
            </div>
          </div>
          {/* Works, Exhibitions, Info — centered vertically on the screen. */}
          <div className="absolute left-12 top-1/2 -translate-y-1/2 flex flex-col gap-y-0">
            {VIEW_LINKS.map(({ view, label, href }) => (
              <div key={view} className="flex flex-wrap items-baseline gap-x-3">
                <Link
                  href={href}
                  scroll={false}
                  onClick={() => {
                    setSearch("");
                    setOpenDesktopNav(false);
                  }}
                  aria-current={pathname === href ? "page" : undefined}
                >
                  {label}
                </Link>
                {/* The current page's link (Works / Exhibitions): " : Index"
                    on the same line — tapping it closes the menu. */}
                {showSizes && view === mode && (
                  <>
                    <span aria-hidden>:</span>
                    {/* Index only (List / Grid / Close Index are in the
                        bar when it's on); grey until on. */}
                    <button
                      type="button"
                      onClick={() => {
                        setWorksLayout(indexOn ? "image" : "grid");
                        setOpenDesktopNav(false);
                      }}
                      aria-pressed={indexOn}
                      className={`cursor-pointer ${indexOn ? "" : "text-neutral-300"}`}
                    >
                      Index
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </nav>
      )}
      {/* Desktop: fixed at the top right (48px in) — the nav line "Elinor
          Silow Works Exhibitions Info", then on the next line (48px from
          line to line; gap-6), on the works / exhibitions pages "Index" (and, on, List / Grid / Close
          Index) and "Filter" (with the image feed), no separators.
          The current page dark, the rest grey (mobile: the links and Index
          in the menu overlay, the filter in the bar). */}
      {!hideNav && (
        <div className="hidden lg:flex fixed top-12 right-12 z-[85] flex-col items-end gap-y-6 font-gensco text-[18px] leading-tight text-neutral-800">
          {/* The nav line. */}
          <div className="flex items-baseline gap-x-6">
            <Link href="/works">Elinor Silow</Link>
            <span>:</span>
            {VIEW_LINKS.map(({ view, label, href }) => (
              <Link
                key={view}
                href={href}
                scroll={false}
                onClick={() => setSearch("")}
                aria-current={pathname === href ? "page" : undefined}
                className={pathname === href ? "" : "text-neutral-300"}
              >
                {label}
              </Link>
            ))}
            {/* Instagram, after Info — on the Info page only. */}
            {pathname === "/info" && (
              <a
                href="https://www.instagram.com/elinorsilow"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="text-neutral-300"
              >
                IG
              </a>
            )}
          </div>
          {/* Works / exhibitions: Index and Filter, in a row of their own
              48px (gap-12) below the nav line. */}
          {showSizes && (
            <div className="flex items-baseline gap-x-6">
              {layoutButtons("flex")}
              {!indexOn && (
                <ActiveFilters allAsFilter dimWhenInactive className="flex" />
              )}
            </div>
          )}
          {/* Index open: Close, on a row of its own below. */}
          {showSizes && indexOn && (
            <button
              type="button"
              onClick={() => setWorksLayout("image")}
              className="cursor-pointer normal-case text-neutral-300"
            >
              Close
            </button>
          )}
        </div>
      )}
      {/* Filter overlay: full height, under the nav (like the menu). */}
      {showSizes && filterOpen && (
        <FilterSettings onClose={() => setFilterOpen(false)} />
      )}
    </>
  );
}
