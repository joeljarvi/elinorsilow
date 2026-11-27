import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWorkBySlug } from "../../../lib/sanity";
import BackdropClose from "@/components/BackdropClose";
import InfoBlock from "@/components/InfoBlock";
import { ViewTransition } from "react";
import { vtName } from "@/lib/viewTransition";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const work = await getWorkBySlug((await params).slug);
  return {
    title: work ? `${work.title.rendered} — elinorsilow.com` : undefined,
  };
}

// A work's own page: the work centered in the viewport, its title,
// materials and "dimensions, year" fixed at the bottom left (as on the
// works stage), Close at the bottom right. Clicking anywhere but the image goes back to the list.
export default async function WorkPage({ params }: Props) {
  const work = await getWorkBySlug((await params).slug);
  if (!work) notFound();
  const lines = [
    work.acf.materials,
    [work.acf.dimensions, work.acf.year].filter(Boolean).join(", "),
  ];
  return (
    <BackdropClose
      fallback="/works"
      // The image at the top (mobile) / centered in the screen (desktop).
      className="relative h-dvh flex flex-col items-center justify-start lg:justify-center text-neutral-800 cursor-pointer"
    >
      {/* The work, centered. Mobile: the full width (p-6 from the edges),
          at most a screen tall; desktop: px-3, at most the screen less
          256px tall. */}
      {work.image_url && (
        <div className="w-full p-6 lg:w-auto lg:max-w-full lg:p-0 lg:px-3">
          {/* The same image as in the feed / grid (by name): it zooms in
              from there, and back out on the way back. */}
          <ViewTransition name={vtName(`/${work.slug}`)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${work.image_url}?h=2000&auto=format`}
              alt={work.title.rendered}
              className="block w-full lg:w-auto h-auto max-w-full max-h-[calc(100dvh-3rem)] lg:max-h-[calc(100dvh-16rem)] object-contain cursor-default"
            />
          </ViewTransition>
        </div>
      )}
      {/* Fixed at the bottom left (p-12): the title, then (gap-6)
          materials and "dimensions, year" — as on the works stage. */}
      <InfoBlock heading title={work.title.rendered} lines={lines} />
    </BackdropClose>
  );
}
