import type { ReactNode } from "react";
import Section from "@/components/ui/Section";
import Reveal from "@/components/ui/Reveal";
import Row from "@/components/ui/Row";
import { ProjectBody, ProjectHeading } from "@/components/ui/ProjectParts";
import AxonControls from "@/components/system-map/scenes/AxonControls";
import F1Controls from "@/components/system-map/scenes/F1Controls";
import JobEngineControls from "@/components/system-map/scenes/JobEngineControls";
import StackrunControls from "@/components/system-map/scenes/StackrunControls";
import ProjectsView from "@/components/system-map/ProjectsView";
import { LORE } from "@/content/lore";
import { PROJECTS, type Project, type SceneId } from "@/content/portfolio";

/** Scenes the visitor can try out get controls on their card. */
const DEMO_CONTROLS: Partial<Record<SceneId, ReactNode>> = {
  axon: <AxonControls />,
  f1: <F1Controls />,
  jobengine: <JobEngineControls />,
  stackrun: <StackrunControls />,
};

function ProjectRow({ project }: { project: Project }) {
  return (
    <Row
      main={<ProjectHeading project={project} />}
      aside={<ProjectBody project={project} />}
    />
  );
}

export default function Projects() {
  const plain = (
    <Section id="projects" label="Projects" lore={LORE.projects}>
      {PROJECTS.map((project) => (
        <ProjectRow key={project.title} project={project} />
      ))}
    </Section>
  );

  const stops = PROJECTS.flatMap((project) =>
    project.scene ? [{ project, scene: project.scene }] : [],
  );
  const cards = stops.map(({ project, scene }, index) => (
    <article key={project.title}>
      <ProjectHeading project={project} lore={LORE.machines[index]} />
      <div className="mt-4 low:mt-3">
        <ProjectBody project={project} />
      </div>
      {DEMO_CONTROLS[scene]}
    </article>
  ));

  const rest = (
    <Reveal>
      {PROJECTS.filter((project) => !project.scene).map((project) => (
        <ProjectRow key={project.title} project={project} />
      ))}
    </Reveal>
  );

  return (
    <ProjectsView
      plain={plain}
      scenes={stops.map(({ scene }) => scene)}
      cards={cards}
      rest={rest}
    />
  );
}
