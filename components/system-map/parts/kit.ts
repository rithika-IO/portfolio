import { createContext, use } from "react";
import * as THREE from "three";
import { SCENE_COLORS } from "@/lib/theme";
import { createCellMaterial } from "./cellMaterial";
import { createDotGeometry } from "./dotMaterial";
import { buildHall } from "./hallDots";

export const COLORS = SCENE_COLORS;

export type BlockColor =
  | "bone"
  | "steel"
  | "red"
  | "cyan"
  | "violet"
  | "brass"
  | "ember";

const BLOCK_COLORS: readonly BlockColor[] = [
  "bone",
  "steel",
  "red",
  "cyan",
  "violet",
  "brass",
  "ember",
];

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

  /** Seconds, for everything that glows. */
  const time = { value: 0 };
  const cells = (shape: "box" | "cylinder") =>
    Object.fromEntries(
      BLOCK_COLORS.map((color) => [
        color,
        createCellMaterial(COLORS[color], shape, time),
      ]),
    ) as Record<BlockColor, THREE.ShaderMaterial>;

  return {
    /** Call once per frame, so the glowing blocks move. */
    tick(seconds: number) {
      time.value = seconds;
    },
    cell: { box: cells("box"), cylinder: cells("cylinder") },
    geometry: {
      box,
      cylinder,
      boxEdges: new THREE.EdgesGeometry(box),
      cylinderEdges: new THREE.EdgesGeometry(cylinder, 30),
      plane,
      /** The same hall stands around every scene. */
      hall: createDotGeometry(buildHall()),
    },
    material: {
      bone: matte("bone"),
      steel: matte("steel"),
      red: matte("red"),
      cyan: matte("cyan"),
      violet: matte("violet"),
      brass: matte("brass"),
      ember: matte("ember"),
      outline: new THREE.LineBasicMaterial({ color: COLORS.bone }),
      pipe: new THREE.MeshBasicMaterial({
        color: COLORS.red,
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
  Object.values(kit.cell).forEach((shape) =>
    Object.values(shape).forEach((material) => material.dispose()),
  );
  Object.values(kit.texture).forEach((texture) => texture.dispose());
}

export const KitContext = createContext<Kit | null>(null);

export function useKit() {
  const kit = use(KitContext);
  if (!kit) throw new Error("System map parts need a KitContext provider");
  return kit;
}
