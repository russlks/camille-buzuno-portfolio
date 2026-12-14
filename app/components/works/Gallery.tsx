"use client";

import { useEffect, useRef, useState } from "react";
import ArtworkCard from "./ArtworkCard";
import type { Artwork } from "../../lib/works";

/* Asymmetric hang (test layout, after Joana Schneider's exhibition pages).
   Works are hung in pairs that share one height, so each canvas keeps its true
   proportions while the pair reads as one wide/narrow composition. Rows sit
   against alternate sides of the wall with generous air between them; a lone
   last work hangs on its own, also alternating. Frames, captions and commerce
   are untouched — only the placement changes. */
export default function Gallery({ works }: { works: Artwork[] }) {
  if (works.length === 0) {
    return (
      <p className="wk-empty label-mono">
        No works match the current filters.
      </p>
    );
  }

  // Pair heights must match exactly, so use each photo's real proportions once
  // it has loaded (the catalogue cm ratio is the starting guess).
  const [ratios, setRatios] = useState<Record<string, number>>({});
  // Images that finished loading before hydration never fire onLoad again.
  const hangRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const found: Record<string, number> = {};
    hangRef.current
      ?.querySelectorAll<HTMLImageElement>("[data-work-id] img")
      .forEach((img) => {
        const id = img.closest<HTMLElement>("[data-work-id]")?.dataset.workId;
        if (id && img.complete && img.naturalWidth)
          found[id] = img.naturalWidth / img.naturalHeight;
      });
    if (Object.keys(found).length) setRatios((m) => ({ ...found, ...m }));
  }, [works]);
  const ratioOf = (w: Artwork) => ratios[w.id] ?? w.widthCm / w.heightCm;

  const rows: Artwork[][] = [];
  for (let i = 0; i < works.length; i += 2) rows.push(works.slice(i, i + 2));

  const eagerIds = new Set(works.slice(0, 4).map((w) => w.id));
  const order = new Map(works.map((w, i) => [w.id, i]));

  return (
    <div className="wk-hang" ref={hangRef}>
      {rows.map((row, r) => {
        const sum = row.reduce((s, w) => s + ratioOf(w), 0);
        return (
          <div
            key={r}
            className="wk-hang-row"
            data-count={row.length}
            data-side={r % 2 === 0 ? "left" : "right"}
            style={{ "--sum": sum } as React.CSSProperties}
          >
            {(r % 2 === 0 ? row : [...row].reverse()).map((w) => (
              <div
                key={w.id}
                className="wk-hang-item"
                data-work-id={w.id}
                style={{ "--ratio": ratioOf(w) } as React.CSSProperties}
                onLoadCapture={(e) => {
                  const img = e.target as HTMLImageElement;
                  if (img.naturalWidth && img.naturalHeight) {
                    const r = img.naturalWidth / img.naturalHeight;
                    setRatios((m) => (m[w.id] === r ? m : { ...m, [w.id]: r }));
                  }
                }}
              >
                <ArtworkCard
                  work={w}
                  index={order.get(w.id) ?? 0}
                  eager={eagerIds.has(w.id)}
                />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
