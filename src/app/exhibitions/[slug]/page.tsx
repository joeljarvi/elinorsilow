import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getAllExhibitions,
  getExhibitionBySlug,
  type Exhibition,
} from "../../../../lib/sanity";
import InfoBlock from "@/components/InfoBlock";
import ExhibitionImages from "@/components/ExhibitionImages";
import ScrollToTop from "@/components/ScrollToTop";
import ShowAtBottom from "@/components/ShowAtBottom";
import ShareButton from "@/components/ShareButton";
import { vtName } from "@/lib/viewTransition";

// An exhibition's images, in order — all of them.
function exhibitionImages(ex: Exhibition) {
  return ex.images;
}

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ex = await getExhibitionBySlug((await params).slug);
  return {
    title: ex ? `${ex.title.rendered} — elinorsilow.com` : undefined,
  };
}

// An exhibition's own page: the title and "year, venue, city, type" fixed
// at the top left (like a work's page), then, centered, the description, all
// its images one under another and the credits; Prev / Next to the
// neighbouring exhibitions.
export default async function ExhibitionPage({ params }: Props) {
  const [ex, all] = await Promise.all([
    getExhibitionBySlug((await params).slug),
    getAllExhibitions(),
  ]);
  if (!ex) notFound();
  const images = exhibitionImages(ex);
  // Prev / Next: the exhibitions in the list's order (newest first),
  // wrapping around at either end.
  const at = all.findIndex((other) => other.id === ex.id);
  const step = (by: number) =>
    all.length > 1 && at !== -1
      ? all[(at + by + all.length) % all.length]
      : null;
  const prev = step(-1);
  const next = step(1);
  const prevNext = (
    <>
      {prev && (
        <Link
          href={`/exhibitions/${prev.slug}`}
          aria-label={`Previous: ${prev.title.rendered}`}
        >
          Prev
        </Link>
      )}
      {next && (
        <Link
          href={`/exhibitions/${next.slug}`}
          aria-label={`Next: ${next.title.rendered}`}
        >
          {/* Mobile: just "Next". */}
          <span className="lg:hidden">Next</span>
          <span className="hidden lg:inline">Next exhibition</span>
        </Link>
      )}
    </>
  );
  return (
    <main className="flex flex-col px-12 text-neutral-800">
      {/* At the top of the page, in the flow (the images start below it):
          the title, then (gap-6) "venue, city" and "year, type" — as on the
          exhibitions stage. */}
      <InfoBlock
        heading
        top
        title={ex.title.rendered}
        lines={[
          [ex.acf.location, ex.acf.city].filter(Boolean).join(", "),
          [
            ex.acf.year,
            ex.acf.exhibition_type && `${ex.acf.exhibition_type} Exhibition`,
          ]
            .filter(Boolean)
            .join(", "),
        ]}
      />
      {/* Once scrolled to the end of the page (48px in from the corners):
          Back to top at the bottom left, Prev / Next at the bottom right. */}
      <ScrollToTop className="fixed bottom-12 left-12 z-80 font-gensco text-[18px] leading-tight text-neutral-800" />
      <ShowAtBottom className="flex fixed bottom-12 right-12 z-80 items-baseline gap-x-3 font-gensco text-[18px] leading-tight text-neutral-800">
        {/* Mobile: Copy (the page's address), before Prev / Next — on
            desktop it's by Close. */}
        <ShareButton className="lg:hidden" />
        {prevNext}
      </ShowAtBottom>
      {/* The description, then all the images, one under another — centered,
          starting below the fixed title. */}
      <div className="flex flex-col items-start gap-y-3">
        {/* The description and the first image share the first screen. */}
        <ExhibitionImages
          images={images}
          title={ex.title.rendered}
          transitionName={vtName(`/exhibitions/${ex.slug}`)}
          // Right below the title block.
          top="pt-0"
          // After the last image, at its left edge (desktop): the
          // description, then the credits.
          outro={
            (ex.acf.description || ex.acf.credits) && (
              <div className="flex flex-col gap-y-6 pb-36">
                {ex.acf.description && (
                  <p className="w-full max-w-full lg:max-w-xl whitespace-pre-line lg:text-justify font-gensco text-[18px] leading-tight">
                    {ex.acf.description}
                  </p>
                )}
                {ex.acf.credits && (
                  <p className="w-full max-w-xl whitespace-pre-line text-justify font-gensco text-[18px] leading-tight">
                    {ex.acf.credits}
                  </p>
                )}
              </div>
            )
          }
        />
      </div>
    </main>
  );
}
