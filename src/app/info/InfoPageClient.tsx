"use client";
import Link from "next/link";
import { useInfo } from "@/context/InfoContext";
import { useIndex } from "@/context/IndexContext";
import { useExhibitions } from "@/context/ExhibitionsContext";
import type { BioBlocks, Press } from "../../../lib/sanity";
import { PortableText, type PortableTextComponents } from "next-sanity";
import type { ReactNode } from "react";

const byYearDesc =
  <T,>(year: (t: T) => number | string) =>
  (a: T, b: T) =>
    Number(year(b)) - Number(year(a));

// "kunstkritikk.se" from "https://kunstkritikk.se/hjartats-energi/".
function siteName(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// One entry: its first part (the title, maybe a link), then the rest joined
// with commas.
// With `href`, the whole row is the link (external ones open in a new
// tab); the part that names the target stays underlined as a cue.
function Entry({
  first,
  rest,
  href,
}: {
  first: ReactNode;
  rest: (string | number | undefined | null | ReactNode)[];
  href?: string;
}) {
  const parts = rest.filter((p) => p !== undefined && p !== null && p !== "");
  const content = (
    <>
      {first}
      {parts.map((p, i) => (
        <span key={i}>, {p}</span>
      ))}
    </>
  );
  if (!href) return <p>{content}</p>;
  const external = /^https?:\/\//.test(href);
  const cls = "block hover:text-neutral-400 transition-colors";
  return (
    <p>
      {external ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={cls}
        >
          {content}
        </a>
      ) : (
        <Link href={href} className={cls}>
          {content}
        </Link>
      )}
    </p>
  );
}

// "12 Mar–4 Apr 2024" from optional "YYYY-MM-DD" dates (the year once
// when both are in it); "" when there are none.
function dateRange(start?: string, end?: string) {
  const fmt = (d: string, year: boolean) =>
    new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      ...(year ? { year: "numeric" } : {}),
    });
  if (start && end) {
    const sameYear = start.slice(0, 4) === end.slice(0, 4);
    return `${fmt(start, !sameYear)}–${fmt(end, true)}`;
  }
  if (start) return `From ${fmt(start, true)}`;
  if (end) return `Until ${fmt(end, true)}`;
  return "";
}

const LINK = "underline underline-offset-4 decoration-1";

// How the Biography's rich text renders: paragraphs, and links (internal
// ones with next/link; "Open in a new tab" ones in a new tab).
const BIO_COMPONENTS: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
  },
  marks: {
    link: ({ value, children, text }) => {
      // A link whose URL was left empty: an email address opens an email
      // (mailto:); anything else shows as plain text.
      const href: string =
        value?.href ||
        (/^\S+@\S+\.\S+$/.test(text) ? `mailto:${text.trim()}` : "");
      if (!href) return <>{children}</>;
      if (href.startsWith("/"))
        return (
          <Link href={href} className={LINK}>
            {children}
          </Link>
        );
      return (
        <a
          href={href}
          className={LINK}
          {...(value?.blank && !href.startsWith("mailto:")
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          {children}
        </a>
      );
    },
  },
};

type Section = {
  key: string;
  title: string;
  // The heading as a link (e.g. "Elinor Silow" → home).
  href?: string;
  count?: number;
  body: ReactNode;
};

// The info page: its title at the top left (where the works / exhibitions
// pages have theirs), then contact and the sections in one column,
// 24px: the bio, then everything dated (exhibitions, grants, press)
// grouped by year, newest first, then education, then the colophon.
export default function InfoPageClient({
  bio = "",
  press = [],
}: {
  // The Biography document's rich text (with links), or plain text.
  bio?: BioBlocks | string;
  press?: Press[];
}) {
  const { educations, grants } = useInfo();
  const { exhibitions, exhibitionList } = useExhibitions();
  // The shared index search filters the lists by any of their text.
  const { search } = useIndex();
  const q = search.trim().toLowerCase();
  const matches = (...parts: (string | number | undefined | null)[]) =>
    !q || parts.filter(Boolean).join(" ").toLowerCase().includes(q);

  // Exhibition history: every exhibition ever — those with pages (the title
  // opens it) and the archive ones from the CV, newest first; an archive
  // entry with the same title as an exhibition is left out (same show).
  const norm = (t: string) => t.trim().toLowerCase();
  const titles = new Set(exhibitions.map((e) => norm(e.title.rendered)));
  const type = (t?: string) =>
    t ? `${t.replace(/ Exhibition$/i, "")} Exhibition` : "";
  const history = [
    ...exhibitions.map((e) => ({
      id: `ex-${e.id}`,
      year: e.acf.year,
      title: e.title.rendered,
      venue: e.acf.location,
      city: e.acf.city,
      type: type(e.acf.exhibition_type),
      slug: e.slug as string | undefined,
      dates: dateRange(e.acf.start_date, e.acf.end_date),
      when: e.acf.start_date || e.acf.end_date || "",
      created: e.date,
    })),
    ...exhibitionList
      .filter((e) => !titles.has(norm(e.title.rendered)))
      .map((e) => ({
        id: `archive-${e.id}`,
        year: e.acf.year,
        title: e.title.rendered,
        venue: e.acf.venue,
        city: e.acf.city,
        type: type(e.acf.exhibition_type),
        slug: undefined as string | undefined,
        dates: dateRange(e.acf.start_date, e.acf.end_date),
        when: e.acf.start_date || e.acf.end_date || "",
        created: e.date,
      })),
  ]
    .filter((e) => matches(e.title, e.venue, e.city, e.type, e.year))
    .sort(byYearDesc((e) => e.year));
  const shownGrants = grants
    .filter((g) => matches(g.acf.title, g.acf.institution, g.acf.year))
    .sort(byYearDesc((g) => g.acf.year));
  const shownEducations = educations
    .filter((e) =>
      matches(e.acf.school, e.acf.city, e.acf.start_year, e.acf.end_year),
    )
    .sort(byYearDesc((e) => e.acf.end_year));
  const shownPress = press.filter((p) =>
    matches(p.title, p.author, p.link, p.year),
  );

  // Everything with a year — exhibitions, grants, press — in one list,
  // newest year first; each entry says what it is (exhibitions by their
  // type).
  const isGrant = (d: { id: string }) => d.id.startsWith("grant-");
  type Dated = {
    id: string;
    year: number;
    // When it was added to the CMS — newest first within a year.
    created: string;
    // Its start (or end) date, if set — the latest first within a year,
    // ahead of those without.
    when?: string;
    node: ReactNode;
  };
  const dated = (
    [
      ...history.map((e) => ({
        id: e.id,
        year: Number(e.year),
        created: e.created,
        when: e.when,
        node: (
          <Entry
            key={e.id}
            first={e.slug ? <span className={LINK}>{e.title}</span> : e.title}
            rest={[e.venue, e.city, e.dates, e.type]}
            href={e.slug ? `/exhibitions/${e.slug}` : undefined}
          />
        ),
      })),
      ...shownGrants.map((g) => ({
        id: `grant-${g.id}`,
        year: Number(g.acf.year),
        created: g.date,
        node: (
          <Entry
            key={`grant-${g.id}`}
            first={g.acf.title}
            rest={[g.acf.institution, "Grant"]}
          />
        ),
      })),
      ...shownPress.map((p) => ({
        id: `press-${p.id}`,
        year: Number(p.year),
        created: p.date,
        node: (
          <Entry
            key={`press-${p.id}`}
            first={p.title}
            rest={[
              p.author,
              p.link && <span className={LINK}>{siteName(p.link)}</span>,
              "Press",
            ]}
            href={p.link || undefined}
          />
        ),
      })),
    ] as Dated[]
  )
    .filter((d) => d.year > 0)
    // Newest year first; within a year, grants last; then those with
    // dates (start, else end), the latest first; then the rest, the last
    // added first.
    .sort(
      (a, b) =>
        b.year - a.year ||
        Number(isGrant(a)) - Number(isGrant(b)) ||
        Number(!a.when) - Number(!b.when) ||
        (b.when ?? "").localeCompare(a.when ?? "") ||
        b.created.localeCompare(a.created),
    );
  // Grouped by year, newest first.
  const years = [...new Set(dated.map((d) => d.year))].sort((a, b) => b - a);

  // The sections, in order: the bio, then one per year (the year as its
  // header, everything from that year below), then education, then the
  // colophon; empty ones
  // are left out.
  const sections = [
    (typeof bio === "string" ? bio : bio.length > 0) && {
      key: "about",
      title: "Elinor Silow",
      href: "/works",
      body: (
        <>
          {typeof bio === "string" ? (
            <p className="whitespace-pre-line">{bio}</p>
          ) : (
            // Rich text: each paragraph its own <p>, links underlined.
            <div className="flex flex-col gap-y-[1em]">
              <PortableText value={bio} components={BIO_COMPONENTS} />
            </div>
          )}
        </>
      ),
    },
    ...years.map((y) => ({
      key: `year-${y}`,
      title: String(y),
      body: dated.filter((d) => d.year === y).map((d) => d.node),
    })),
    // Education: its own section, after the years (newest first).
    shownEducations.length > 0 && {
      key: "education",
      title: "Education",
      body: shownEducations.map((e) => (
        <Entry
          key={`edu-${e.id}`}
          first={e.acf.school}
          rest={[
            e.acf.city,
            [e.acf.start_year, e.acf.end_year].filter(Boolean).join("–"),
          ]}
        />
      )),
    },
    {
      key: "colophon",
      title: "Colophon",
      body: (
        <>
          <Entry
            first="Design & code"
            rest={[
              <span key="j" className={LINK}>
                Joel Järvi
              </span>,
            ]}
            href="/"
          />
          <Entry first="Typefaces" rest={["Gensco"]} />
        </>
      ),
    },
  ].filter(Boolean) as Section[];

  return (
    <section className="relative w-full min-h-dvh bg-background text-neutral-800">
      {/* As on the Index list: the page background over the top 48px
          (the text's pt-12), fading out below it; at the bottom the fade
          just above the nav bar (mobile), or — desktop — the background
          over the last 48px with the fade above it. The text fades as it
          scrolls off. */}
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 h-12 z-[79] bg-background pointer-events-none"
      />
      <div
        aria-hidden
        className="fixed inset-x-0 top-12 h-12 z-[79] bg-linear-to-b from-background to-transparent pointer-events-none"
      />
      <div
        aria-hidden
        className="hidden lg:block fixed inset-x-0 bottom-0 h-12 z-[79] bg-background pointer-events-none"
      />
      <div
        aria-hidden
        className="fixed inset-x-0 bottom-[var(--nav-h,6rem)] lg:bottom-12 h-12 z-[79] bg-linear-to-t from-background to-transparent pointer-events-none"
      />
      {/* The page's title, at the top left (where the works and
          exhibitions pages have theirs), scrolling with the page. */}

      {/* Everything below the title — contact, then the sections — in one
          column, 24px. */}
      <div className="flex flex-col max-w-4xl p-12 max-lg:pb-[calc(var(--nav-h,6rem)+3rem)] font-gensco text-[18px] lg:text-[24px] leading-tight">
        {sections.map((section) => (
          <div key={section.key} className="flex flex-col mb-6">
            <h2 className="font-gensco normal-case text-[18px] lg:text-[24px] leading-tight indent-0 mb-3 lg:indent-0 lg:mb-3">
              {section.href ? (
                <Link href={section.href}>{section.title}</Link>
              ) : (
                section.title
              )}
            </h2>
            {section.body}
          </div>
        ))}
      </div>
    </section>
  );
}
