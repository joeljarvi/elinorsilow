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
import { Fragment, useRef } from "react";
import { useCssHeightVar } from "@/lib/useCssHeightVar";
import {
  useFirstLoad,
  useTyped,
  REVEAL_NAV,
  REVEAL_WAIT,
} from "@/lib/firstLoad";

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
  const indexViews: WorksLayout[] = mode === "works" ? ["list", "grid"] : [];
  const layoutButtons = (className: string) => (
    <span className={`items-baseline gap-x-3 normal-case ${className}`}>
      <button
        type="button"
        onClick={() => setWorksLayout(indexOn ? "image" : "list")}
        aria-pressed={indexOn}
        // Grey until on.
        className={`cursor-pointer normal-case ${indexOn ? "" : "text-neutral-400"}`}
      >
        Index
      </button>
      {indexOn && indexViews.length > 0 && (
        <>
          <span>:</span>
          {indexViews.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setWorksLayout(v)}
              aria-pressed={worksLayout === v}
              className={`cursor-pointer normal-case ${worksLayout === v ? "" : "opacity-50"}`}
            >
              {LAYOUT_LABEL[v]}
            </button>
          ))}
        </>
      )}
      {/* Open: Close — back to the image feed. */}
      {indexOn && (
        <button
          type="button"
          onClick={() => setWorksLayout("image")}
          className="cursor-pointer normal-case"
        >
          Close
        </button>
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
  const showBack = exhibitionPage || workPage;
  // An exhibition's page: always the exhibitions list (Prev / Next step
  // between exhibitions, so history would just retrace them). A work's page:
  // where the visitor came from, else the works.
  const goBack = () => {
    if (exhibitionPage) router.push("/exhibitions");
    else if (document.referrer.startsWith(window.location.origin))
      router.back();
    else router.push("/works");
  };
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
  const firstLoad = useFirstLoad();
  // …on the feeds, after the title has typed itself out.
  const typed = useTyped(firstLoad && showSizes);
  useCssHeightVar(navRef, "--nav-h", !showBack);

  if (pathname.startsWith("/studio")) return null;

  return (
    <>
      {/* Close (an exhibition's or a work's own page), fixed top right —
          the only nav there. */}
      {showBack && (
        <button
          type="button"
          onClick={goBack}
          // 12px in from the top-right corner, on every screen.
          className={`fixed top-3 right-3 z-80 font-gensco text-[18px] leading-tight text-neutral-800 cursor-pointer`}
        >
          Close
        </button>
      )}
      {/* The nav, a bar fixed across the bottom (mobile and desktop alike):
          "Elinor Silow" (home) and Menu at the bottom left. Desktop: Menu opens
          to "Menu:" with Works, Exhibitions and Info beside it; mobile: it
          opens the overlay below. Stays above modals (z-80 > their z-70). */}
      <nav
        ref={navRef}
        className={`fixed  inset-x-0 bottom-0 z-80 ${showBack ? "hidden" : "flex"} items-end justify-center lg:justify-between gap-x-2 lg:gap-x-6 h-12 lg:h-12 px-3 lg:px-3 pt-0 pb-3 lg:pb-3 bg-background lg:bg-transparent ${navShown ? "" : "pointer-events-none"} ${firstLoad && showSizes ? (typed ? REVEAL_NAV : REVEAL_WAIT) : ""}`}
      >
        {/* A separator line along the top of the bar, mx-3 in from the
            edges. */}

        {/* Mobile: "Elinor Silow / Works / Exhibitions / Info", centered,
            with "/" between, the current page dark (desktop: Elinor Silow,
            Menu… at the left and Index at the right, no slashes). */}
        <span className="flex flex-wrap items-baseline gap-x-2 lg:gap-x-4 font-gensco text-[18px] leading-tight whitespace-nowrap text-neutral-800">
          <Link
            href="/works"
            style={navReveal(navShown, 0).style}
            // Mobile, menu open: grey (only Menu is dark then).
            className={`${open ? "max-lg:text-neutral-400" : ""} ${navReveal(navShown, 0).className}`}
          >
            Elinor Silow
          </Link>
          <span aria-hidden className="lg:hidden text-neutral-400">
            /
          </span>
          {/* Mobile: the views' links. */}
          <span className="flex lg:hidden items-baseline gap-x-2">
            {VIEW_LINKS.map(({ view, label, href }, i) => (
              <Fragment key={view}>
                {i > 0 && (
                  <span aria-hidden className="text-neutral-400">
                    /
                  </span>
                )}
                <Link
                  href={href}
                  scroll={false}
                  onClick={() => setSearch("")}
                  aria-current={pathname === href ? "page" : undefined}
                  className={pathname === href ? "" : "text-neutral-400"}
                >
                  {label}
                </Link>
              </Fragment>
            ))}
          </span>
          {/* Menu (and, open, ": Works Exhibitions Info"), normal case —
              next to the logo at the left (desktop only). */}
          <span className="hidden lg:flex font-gensco font-normal text-[18px]  items-baseline gap-x-3 justify-between normal-case lg:justify-start">
            <button
              type="button"
              style={navReveal(navShown, 1).style}
              // Grey until open.
              className={`cursor-pointer normal-case ${open ? "" : "text-neutral-400"} ${navReveal(navShown, 1).className}`}
              onClick={toggleOpen}
              aria-expanded={open}
            >
              {/* Mobile: "Close" while the menu overlay is open. */}
              {open ? (
                <>
                  <span className="lg:hidden">Close</span>
                  <span className="hidden lg:inline">Menu</span>
                </>
              ) : (
                "Menu"
              )}
            </button>
            <span className="hidden lg:flex items-baseline gap-x-3 font-gensco text-[18px] font-normal normal-case">
              <span className=" ">:</span>
              {open &&
                VIEW_LINKS.map(({ view, label, href }, i) => (
                  <Link
                    key={view}
                    href={href}
                    scroll={false}
                    onClick={() => {
                      setSearch("");
                      // Desktop: the menu stays open.
                      if (!window.matchMedia("(min-width: 1024px)").matches)
                        setOpenDesktopNav(false);
                    }}
                    aria-current={pathname === href ? "page" : undefined}
                    className={pathname === href ? "" : "opacity-50  "}
                  >
                    {label}
                  </Link>
                ))}
            </span>
          </span>
        </span>
        {/* The works / exhibitions lists: Filter (opens the Filter overlay;
            the button stays above it to close it) — at the right, on the
            same baseline as the name and Menu. Mobile: just Filter (search
            and Vertical / Grid are in the Filter menu there). */}
        {/* Right side (works / exhibitions): search, List / Image and
            Filter. */}
        <div className="flex items-baseline gap-x-2 lg:gap-x-3 font-gensco text-[18px] font-normal tracking-wide leading-tight whitespace-nowrap text-neutral-800">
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
                className={`hidden w-32 p-0 border-0 bg-transparent outline-none normal-case placeholder:text-neutral-400 ${navReveal(navShown, 2).className}`}
              />
              {/* Index (and, on works, List / Grid) — at the right of the
                bar, desktop only (hidden on mobile for now). */}
              {layoutButtons(
                `hidden lg:flex ${navReveal(navShown, 3).className}`,
              )}
            </>
          )}
          {/* Info: Instagram, at the right of the bar ("IG" on mobile). */}
          {pathname === "/info" && (
            <span aria-hidden className="lg:hidden text-neutral-400">
              /
            </span>
          )}
          {pathname === "/info" && (
            <a
              href="https://www.instagram.com/elinorsilow"
              target="_blank"
              rel="noopener noreferrer"
              style={navReveal(navShown, 2).style}
              aria-label="Instagram"
              className={`normal-case text-neutral-400 ${navReveal(navShown, 2).className}`}
            >
              <span className="lg:hidden">IG</span>
              <span className="hidden lg:inline">Instagram</span>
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
      {open && !showBack && (
        <nav className="lg:hidden fixed  bottom-0 left-0 z-[75] flex flex-col items-start justify-between gap-y-0 px-3 pt-3 pb-12 bg-background font-gensco text-[36px] leading-none text-neutral-800 w-full h-full">
          <div className="flex flex-col w-full">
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
          <div className="absolute left-3 top-1/2 -translate-y-1/2 flex flex-col">
            {VIEW_LINKS.map(({ view, label, href }) => (
              <Fragment key={view}>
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
              </Fragment>
            ))}
          </div>
        </nav>
      )}
      {/* Mobile: Index (and, on, List / Grid / Close), fixed at the top
          right of the page (desktop: in the bar). */}
      {showSizes &&
        !showBack &&
        layoutButtons(
          "fixed top-3 right-3 z-[71] flex lg:hidden font-gensco text-[18px] leading-tight text-neutral-800",
        )}
      {/* Filter overlay: full height, under the nav (like the menu). */}
      {showSizes && filterOpen && (
        <FilterSettings onClose={() => setFilterOpen(false)} />
      )}
    </>
  );
}
