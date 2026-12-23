"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import MapErrorBoundary from "./MapErrorBoundary";
import { CARD_LEFT, CARD_WIDTH, GRID_PX } from "./layout";

const SystemMapCanvas = dynamic(() => import("./SystemMapCanvas"), {
  ssr: false,
});

interface SystemMapProps {
  cards: readonly ReactNode[];
  onFailure: () => void;
}

export default function SystemMap({ cards, onFailure }: SystemMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const stopsRef = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);
  const [isOnScreen, setIsOnScreen] = useState(false);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Once loaded the canvas stays mounted, so "near" only ever turns on.
    const nearObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setIsNear(true);
        nearObserver.disconnect();
      },
      { rootMargin: "25% 0px" },
    );
    // A busy page can deliver several entries at once. The last is current.
    const screenObserver = new IntersectionObserver((entries) =>
      setIsOnScreen(entries[entries.length - 1].isIntersecting),
    );

    nearObserver.observe(map);
    screenObserver.observe(map);
    return () => {
      nearObserver.disconnect();
      screenObserver.disconnect();
    };
  }, []);

  return (
    <div
      ref={mapRef}
      className="relative bg-cream"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(0, 0, 0, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 0, 0, 0.08) 1px, transparent 1px)",
        backgroundSize: `${GRID_PX}px ${GRID_PX}px`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none sticky top-0 h-svh w-full"
      >
        {isNear && (
          <MapErrorBoundary onError={onFailure}>
            <SystemMapCanvas
              stopsRef={stopsRef}
              isOnScreen={isOnScreen}
              onContextLost={onFailure}
            />
          </MapErrorBoundary>
        )}
      </div>

      <div
        ref={stopsRef}
        className="pointer-events-none relative z-10 -mt-[100svh]"
      >
        {cards.map((card, index) => (
          <div key={index} className="h-[350svh] pt-24">
            <div
              className="pointer-events-auto sticky top-24 max-h-[calc(100svh-8rem)] overflow-y-auto rounded-3xl bg-ink p-7 text-cream xl:p-9"
              style={{
                marginLeft: `${CARD_LEFT * 100}%`,
                width: `${CARD_WIDTH * 100}%`,
              }}
            >
              {card}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
