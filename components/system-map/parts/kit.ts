import { createContext, use } from "react";
import * as THREE from "three";

/** Same values as the colour tokens in app/globals.css. */
export const COLORS = {
  cream: "#ECE7E0",
  gridLine: "#D9D5CE",
  ink: "#0B0B0C",
  coral: "#F06A4E",
  teal: "#5EC8BE",
  pink: "#E8476A",
  yellow: "#F5C842",
  orange: "#F08A3C",
  green: "#8EDB5A",
} as const;

export type BlockColor = Exclude<keyof typeof COLORS, "ink" | "gridLine">;

function matte(color: BlockColor) {
  // The offset pushes faces back a little so the ink edges stay crisp.
  return new THREE.MeshLambertMaterial({
    color: COLORS[color],
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

/** Geometries and materials shared by every part in the canvas. */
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
      coral: matte("coral"),
      teal: matte("teal"),
      pink: matte("pink"),
      yellow: matte("yellow"),
      orange: matte("orange"),
      green: matte("green"),
      outline: new THREE.LineBasicMaterial({ color: COLORS.ink }),
      footprint: new THREE.LineBasicMaterial({
        color: COLORS.ink,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
      pipe: new THREE.MeshBasicMaterial({
        color: COLORS.ink,
        side: THREE.DoubleSide,
      }),
    },
  };
}

export type Kit = ReturnType<typeof createKit>;

export function disposeKit(kit: Kit) {
  Object.values(kit.geometry).forEach((geometry) => geometry.dispose());
  Object.values(kit.material).forEach((material) => material.dispose());
}

export const KitContext = createContext<Kit | null>(null);

export function useKit() {
  const kit = use(KitContext);
  if (!kit) throw new Error("System map parts need a KitContext provider");
  return kit;
}
