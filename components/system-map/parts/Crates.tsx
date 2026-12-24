import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  MOVE_DURATION,
  type JobSimulation,
  type SimJob,
} from "../scenes/jobSimulation";
import {
  API,
  DONE,
  RUNNING_FROM,
  TABLE,
  WORKERS,
  WORKER_SIZE,
} from "../scenes/jobEngineLayout";
import { smooth, within } from "../timeline";
import { useKit } from "./kit";

const POOL_SIZE = 16;
const SIZE = 0.85;
const SLOT_GAP = 1.45;
/** Height of the arc a crate makes when it moves. */
const HOP = 1.6;

interface Placement {
  jobId: number;
  status: SimJob["status"];
  from: THREE.Vector3;
}

interface CratesProps {
  progress: RefObject<number>;
  simulation: JobSimulation;
}

/** Writes where a job belongs right now. */
function writeTarget(out: THREE.Vector3, job: SimJob, slot: number) {
  if (job.status === "pending") {
    out.set(TABLE.right - 0.9 - slot * SLOT_GAP, TABLE.height, TABLE.z);
    return;
  }
  const worker = WORKERS[job.worker];
  if (job.status === "claimed") out.set(worker.x, WORKER_SIZE[1], worker.z);
  else out.set(worker.x, DONE.height, DONE.z);
}

/** Every job as a crate: yellow, green when done, coral after a recovery. */
export default function Crates({ progress, simulation }: CratesProps) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const placements = useRef<(Placement | null)[]>(
    Array.from({ length: POOL_SIZE }, () => null),
  );
  const target = useRef(new THREE.Vector3());
  const { geometry, material } = useKit();

  useFrame((_, delta) => {
    const shown = within(progress.current, [RUNNING_FROM - 0.04, RUNNING_FROM]);
    const pool = placements.current;
    const { jobs } = simulation;
    const pending = simulation.pending();

    // Free the crates of jobs that are gone, then give new jobs a crate.
    pool.forEach((placement, index) => {
      if (placement && !jobs.some((job) => job.id === placement.jobId)) {
        pool[index] = null;
      }
    });
    jobs.forEach((job) => {
      if (pool.some((placement) => placement?.jobId === job.id)) return;
      const free = pool.indexOf(null);
      if (free === -1) return;
      pool[free] = {
        jobId: job.id,
        status: job.status,
        from: new THREE.Vector3(API.x, 1.4, API.z),
      };
      groupRefs.current[free]?.position.set(API.x, 1.4, API.z);
    });

    pool.forEach((placement, index) => {
      const group = groupRefs.current[index];
      if (!group) return;
      const job = placement && jobs.find(({ id }) => id === placement.jobId);
      group.visible = Boolean(job) && shown > 0;
      if (!placement || !job) return;

      if (placement.status !== job.status) {
        placement.status = job.status;
        placement.from.copy(group.position);
      }
      writeTarget(target.current, job, pending.indexOf(job));

      const t = Math.min(job.age / MOVE_DURATION, 1);
      if (t < 1) {
        group.position.lerpVectors(placement.from, target.current, smooth(t));
        group.position.y += Math.sin(t * Math.PI) * HOP;
      } else {
        // Also closes the gap when a job ahead in the queue leaves.
        group.position.lerp(target.current, 1 - Math.exp(-10 * delta));
      }

      const isLeaving = job.status === "succeeded" && t === 1;
      const size = isLeaving
        ? Math.max(1 - (job.age - MOVE_DURATION) / 1.4, 0.01)
        : 1;
      group.scale.setScalar(SIZE * size * shown);

      const mesh = group.children[0];
      if (mesh instanceof THREE.Mesh) {
        if (job.status === "succeeded") mesh.material = material.green;
        else if (job.isRecovered) mesh.material = material.coral;
        else mesh.material = material.yellow;
      }
    });
  });

  return Array.from({ length: POOL_SIZE }, (_, index) => (
    <group
      key={index}
      ref={(group) => {
        groupRefs.current[index] = group;
      }}
      visible={false}
    >
      <mesh geometry={geometry.box} material={material.yellow} />
      <lineSegments geometry={geometry.boxEdges} material={material.outline} />
    </group>
  ));
}
