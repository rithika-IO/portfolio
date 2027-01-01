"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import type { SceneId } from "@/content/portfolio";
import { createQualityGuard } from "@/lib/dots/quality";
import { FOV } from "./cameraPose";
import Bay, { BAY_WIDTH } from "./parts/Bay";
import CameraRig from "./parts/CameraRig";
import Floor from "./parts/Floor";
import { LabelFontContext } from "./parts/Label";
import { COLORS, createKit, disposeKit, KitContext } from "./parts/kit";
import { loadDisplayFont } from "./parts/labelTexture";
import { SCENES } from "./scenes/registry";
import { useMapPosition } from "./useMapPosition";

/** Higher follows the scrollbar more tightly. */
const DAMPING = 6;
/** Canvas pixels per CSS pixel. More is hard to see here, and much slower. */
const MAX_DPR = 1.5;

interface SystemMapCanvasProps {
  /** One per stop, in the same order. */
  scenes: readonly SceneId[];
  stopsRef: RefObject<HTMLElement | null>;
  isOnScreen: boolean;
  onContextLost: () => void;
}

export default function SystemMapCanvas({
  scenes,
  stopsRef,
  isOnScreen,
  onContextLost,
}: SystemMapCanvasProps) {
  const scrollPosition = useMapPosition(stopsRef);
  const [sharpness, setSharpness] = useState(1);

  return (
    <Canvas
      flat
      dpr={Math.min(Math.max(window.devicePixelRatio, 1), MAX_DPR) * sharpness}
      frameloop={isOnScreen ? "always" : "never"}
      camera={{ fov: FOV, near: 1, far: 200 }}
      resize={{ scroll: false }}
      // Fiber sets "auto" on its wrapper, which would block the page below.
      style={{ pointerEvents: "none" }}
    >
      <color attach="background" args={[COLORS.void]} />
      <fog attach="fog" args={[COLORS.void, 50, 100]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[-3, 8, 6]} intensity={1.7} />
      <ContextLossListener onContextLost={onContextLost} />
      <SpeedGuard onSlow={setSharpness} />
      <MapContents scenes={scenes} scrollPosition={scrollPosition} />
    </Canvas>
  );
}

/** Makes the picture a little less sharp on a device that cannot keep up. */
function SpeedGuard({ onSlow }: { onSlow: (sharpness: number) => void }) {
  const guardRef = useRef<ReturnType<typeof createQualityGuard>>(null);

  useEffect(() => {
    const guard = createQualityGuard(() => onSlow(guard.level));
    guardRef.current = guard;
  }, [onSlow]);
  useFrame((_, delta) => guardRef.current?.measure(delta * 1000));

  return null;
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
  scenes,
  scrollPosition,
}: {
  scenes: readonly SceneId[];
  scrollPosition: RefObject<number>;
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

  const position = useRef(0);
  const lastElapsed = useRef(Infinity);

  // Negative priority: runs before the parts read the value in this frame.
  useFrame(({ clock }, delta) => {
    // Fiber restarts the clock when the map comes back on screen. Jump to the
    // scroll position then instead of replaying everything in between.
    const resumed = clock.elapsedTime < lastElapsed.current;
    lastElapsed.current = clock.elapsedTime;
    position.current = resumed
      ? scrollPosition.current
      : THREE.MathUtils.damp(
          position.current,
          scrollPosition.current,
          DAMPING,
          delta,
        );
  }, -1);

  const cameraStops = useMemo(
    () =>
      scenes.map((id, index) => ({
        offset: index * BAY_WIDTH,
        keys: SCENES[id].keys,
      })),
    [scenes],
  );

  return (
    <KitContext value={kit}>
      <LabelFontContext value={labelFont}>
        <Floor />
        <CameraRig position={position} stops={cameraStops} />
        {scenes.map((id, index) => (
          <Bay key={id} id={id} index={index} position={position} />
        ))}
      </LabelFontContext>
    </KitContext>
  );
}
