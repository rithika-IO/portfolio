import type { ComponentType, RefObject } from "react";
import type { SceneId } from "@/content/portfolio";
import type { CameraKey } from "../cameraPose";
import { CAMERA_KEYS as AXON_KEYS } from "./axonLayout";
import AxonScene from "./AxonScene";
import { CAMERA_KEYS as CODE_GUARDIAN_KEYS } from "./codeGuardianLayout";
import CodeGuardianScene from "./CodeGuardianScene";
import { CAMERA_KEYS as F1_KEYS } from "./f1Layout";
import F1Scene from "./F1Scene";
import { CAMERA_KEYS as JOB_ENGINE_KEYS } from "./jobEngineLayout";
import JobEngineScene from "./JobEngineScene";
import { CAMERA_KEYS as STACKRUN_KEYS } from "./stackrunLayout";
import StackrunScene from "./StackrunScene";

export interface SceneProps {
  /**
   * 0..1 while the visitor scrolls through this scene. Negative while the
   * camera is still on its way here, above 1 once it leaves.
   */
  progress: RefObject<number>;
}

interface SceneDefinition {
  Scene: ComponentType<SceneProps>;
  keys: readonly CameraKey[];
}

/** To add a scene: one entry here, and `scene` on the project in portfolio.ts. */
export const SCENES: Record<SceneId, SceneDefinition> = {
  axon: { Scene: AxonScene, keys: AXON_KEYS },
  codeguardian: { Scene: CodeGuardianScene, keys: CODE_GUARDIAN_KEYS },
  f1: { Scene: F1Scene, keys: F1_KEYS },
  jobengine: { Scene: JobEngineScene, keys: JOB_ENGINE_KEYS },
  stackrun: { Scene: StackrunScene, keys: STACKRUN_KEYS },
};
