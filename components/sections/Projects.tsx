import Section from "@/components/ui/Section";
import Reveal from "@/components/ui/Reveal";
import Row from "@/components/ui/Row";
import { ProjectBody, ProjectHeading } from "@/components/ui/ProjectParts";
import JobEngineControls from "@/components/system-map/scenes/JobEngineControls";
import ProjectsView from "@/components/system-map/ProjectsView";
import { PROJECTS, type Project } from "@/content/portfolio";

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
    <Section id="projects" label="Projects" color="pink">
      {PROJECTS.map((project) => (
        <ProjectRow key={project.title} project={project} />
      ))}
    </Section>
  );

  const stops = PROJECTS.flatMap((project) =>
    project.scene ? [{ project, scene: project.scene }] : [],
  );
  const cards = stops.map(({ project, scene }) => (
    <article key={project.title}>
      <ProjectHeading project={project} />
      <div className="mt-6">
        <ProjectBody project={project} />
      </div>
      {scene === "jobengine" && <JobEngineControls />}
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
