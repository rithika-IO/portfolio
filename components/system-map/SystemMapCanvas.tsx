"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { FOV } from "./cameraPose";
import Floor from "./parts/Floor";
import { LabelFontContext } from "./parts/Label";
import { COLORS, createKit, disposeKit, KitContext } from "./parts/kit";
import { loadDisplayFont } from "./parts/labelTexture";
import CodeGuardianScene from "./scenes/CodeGuardianScene";
import { useMapProgress } from "./useMapProgress";

/** Higher follows the scrollbar more tightly. */
const DAMPING = 6;

interface SystemMapCanvasProps {
  stopsRef: RefObject<HTMLElement | null>;
  isOnScreen: boolean;
  onContextLost: () => void;
}

export default function SystemMapCanvas({
  stopsRef,
  isOnScreen,
  onContextLost,
}: SystemMapCanvasProps) {
  const scrollProgress = useMapProgress(stopsRef, 0);

  return (
    <Canvas
      flat
      dpr={[1, 1.5]}
      frameloop={isOnScreen ? "always" : "never"}
      camera={{ fov: FOV, near: 1, far: 200 }}
      resize={{ scroll: false }}
      // Fiber sets "auto" on its wrapper, which would block the page below.
      style={{ pointerEvents: "none" }}
    >
      <color attach="background" args={[COLORS.cream]} />
      <fog attach="fog" args={[COLORS.cream, 50, 100]} />
      <ambientLight intensity={2} />
      <directionalLight position={[-3, 8, 6]} intensity={1.5} />
      <ContextLossListener onContextLost={onContextLost} />
      <MapContents scrollProgress={scrollProgress} />
    </Canvas>
  );
}

/** Fiber loses the context on purpose after unmounting, so stop listening then. */
function ContextLossListener({ onContextLost }: { onContextLost: () => void }) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    // It may already be gone if the GPU failed while the canvas was starting.
    if (gl.getContext().isContextLost()) onContextLost();
    canvas.addEventListener("webglcontextlost", onContextLost);
    return () => canvas.removeEventListener("webglcontextlost", onContextLost);
  }, [gl, onContextLost]);

  return null;
}

function MapContents({
  scrollProgress,
}: {
  scrollProgress: RefObject<number>;
}) {
  const [kit] = useState(createKit);
  useEffect(() => () => disposeKit(kit), [kit]);

  const [labelFont, setLabelFont] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadDisplayFont().then(
      (family) => {
        if (!cancelled) setLabelFont(family);
      },
      () => {
        // The font file failed to load. Labels still matter, so use a fallback.
        if (!cancelled) setLabelFont("sans-serif");
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const progress = useRef(0);
  const lastElapsed = useRef(Infinity);

  // Negative priority: runs before the parts read the value in this frame.
  useFrame(({ clock }, delta) => {
    // Fiber restarts the clock when the map comes back on screen. Jump to the
    // scroll position then instead of replaying everything in between.
    const resumed = clock.elapsedTime < lastElapsed.current;
    lastElapsed.current = clock.elapsedTime;
    progress.current = resumed
      ? scrollProgress.current
      : THREE.MathUtils.damp(
          progress.current,
          scrollProgress.current,
          DAMPING,
          delta,
        );
  }, -1);

  return (
    <KitContext value={kit}>
      <LabelFontContext value={labelFont}>
        <Floor />
        <CodeGuardianScene progress={progress} />
      </LabelFontContext>
    </KitContext>
  );
}
