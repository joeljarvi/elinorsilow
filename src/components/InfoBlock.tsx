// The title and details of a work / an exhibition, fixed at the bottom left
// — as on the works / exhibitions stages: the title, then (gap-6) the detail
// lines (e.g. materials, then "dimensions, year"); p-12 from the corner. Optional children (the stage's counter) follow
// after a double gap.
import type { ReactNode } from "react";

export default function InfoBlock({
  title,
  lines,
  heading = false,
  top = false,
  className = "",
  children,
}: {
  title: string;
  lines: string[];
  // The page's h1 (a work's / an exhibition's own page).
  heading?: boolean;
  // At the top of the page instead, in the flow (not fixed): pt-12 / pb-12
  // — its left edge set by the page.
  top?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const Title = heading ? "h1" : "p";
  const shown = lines.filter(Boolean);
  return (
    <div
      className={`${top ? "relative pt-12 pb-12" : "fixed left-0 bottom-0 p-12"} z-10 flex flex-col gap-y-6 font-gensco text-[18px] leading-tight text-left text-neutral-800 pointer-events-none ${className}`}
    >
      <Title className="font-normal">{title}</Title>
      {shown.length > 0 && (
        <div>
          {shown.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
