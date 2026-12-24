import { useFrame } from "@react-three/fiber";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import type { BufferGeometry, Mesh, MeshBasicMaterial } from "three";
import { within, type Range } from "../timeline";
import { useKit } from "./kit";
import { createLabelTexture } from "./labelTexture";

/** Font family for labels, or null while the font is still loading. */
export const LabelFontContext = createContext<string | null>(null);

export interface LabelProps {
  progress: RefObject<number>;
  /** When the label fades in. */
  range: Range;
  /** Use "\n" to break lines. */
  text: string;
  /** Left edge or centre of the text (see align), as [x, z]. */
  position: readonly [x: number, z: number];
  align?: "left" | "center";
  /** Font size in floor units. */
  size?: number;
  /** Height of the surface the text lies on. */
  base?: number;
}

export default function Label(props: LabelProps) {
  const family = use(LabelFontContext);
  return family === null ? null : <LabelMesh {...props} family={family} />;
}

function LabelMesh({
  progress,
  range,
  text,
  position: [x, z],
  align = "center",
  size = 0.75,
  base = 0,
  family,
}: LabelProps & { family: string }) {
  const meshRef = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const { geometry } = useKit();
  const label = useMemo(
    () => createLabelTexture(text, family, align),
    [text, family, align],
  );
  useEffect(() => () => label.texture.dispose(), [label]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = within(progress.current, range);
    mesh.visible = t > 0;
    mesh.material.opacity = t;
  });

  const width = label.width * size;
  return (
    <mesh
      ref={meshRef}
      visible={false}
      geometry={geometry.plane}
      position={[align === "left" ? x + width / 2 : x, base + 0.02, z]}
      scale={[width, 1, label.height * size]}
    >
      <meshBasicMaterial map={label.texture} transparent depthWrite={false} />
    </mesh>
  );
}
