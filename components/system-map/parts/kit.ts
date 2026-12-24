import { createContext, use } from "react";
import * as THREE from "three";

/** Same values as the colour tokens in app/globals.css. */
export const COLORS = {
  cream: "#ECE7E0",
  /** Coral at 14% on ink. */
  gridLine: "#2B1815",
  steel: "#24242A",
  rack: "#1B1B20",
  ink: "#0B0B0C",
  coral: "#F06A4E",
  teal: "#5EC8BE",
  pink: "#E8476A",
  yellow: "#F5C842",
  orange: "#F08A3C",
  green: "#8EDB5A",
} as const;

export type BlockColor = Exclude<
  keyof typeof COLORS,
  "ink" | "gridLine" | "rack"
>;

function matte(color: BlockColor) {
  // The offset pushes faces back a little so the outlines stay crisp.
  return new THREE.MeshLambertMaterial({
    color: COLORS[color],
    // Some light of its own, so colours stay bright in the dark room.
    emissive: COLORS[color],
    emissiveIntensity: color === "steel" ? 0.15 : 0.32,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

/** A soft round spot, tinted by each block to light the floor around it. */
function createGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");

  const half = size / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.35)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/** Geometries, materials and textures shared by every part in the canvas. */
export function createKit() {
  // Unit shapes standing on the floor, so scaling y grows them upwards.
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 48).translate(
    0,
    0.5,
    0,
  );

  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const disc = new THREE.CircleGeometry(0.5, 48).rotateX(-Math.PI / 2);

  return {
    geometry: {
      box,
      cylinder,
      boxEdges: new THREE.EdgesGeometry(box),
      cylinderEdges: new THREE.EdgesGeometry(cylinder, 30),
      plane,
      disc,
      boxFootprint: new THREE.EdgesGeometry(plane),
      cylinderFootprint: new THREE.EdgesGeometry(disc),
    },
    material: {
      cream: matte("cream"),
      steel: matte("steel"),
      coral: matte("coral"),
      teal: matte("teal"),
      pink: matte("pink"),
      yellow: matte("yellow"),
      orange: matte("orange"),
      green: matte("green"),
      outline: new THREE.LineBasicMaterial({ color: COLORS.cream }),
      footprint: new THREE.LineBasicMaterial({
        color: COLORS.coral,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
      pipe: new THREE.MeshBasicMaterial({
        color: COLORS.coral,
        side: THREE.DoubleSide,
      }),
    },
    texture: { glow: createGlowTexture() },
  };
}

export type Kit = ReturnType<typeof createKit>;

export function disposeKit(kit: Kit) {
  Object.values(kit.geometry).forEach((geometry) => geometry.dispose());
  Object.values(kit.material).forEach((material) => material.dispose());
  Object.values(kit.texture).forEach((texture) => texture.dispose());
}

export const KitContext = createContext<Kit | null>(null);

export function useKit() {
  const kit = use(KitContext);
  if (!kit) throw new Error("System map parts need a KitContext provider");
  return kit;
}
