import ArrowIcon from "@/components/ui/ArrowIcon";
import type { Project } from "@/content/portfolio";

interface ProjectPartProps {
  project: Project;
}

export function ProjectHeading({ project }: ProjectPartProps) {
  return (
    <div>
      <h3 className="font-display text-3xl leading-none tracking-wide text-bone md:text-4xl">
        {project.title}
      </h3>
      <p className="mt-2 text-xs text-muted md:text-sm">
        {project.year}
      </p>
    </div>
  );
}

export function ProjectBody({ project }: ProjectPartProps) {
  return (
    <div>
      <p className="text-sm leading-relaxed text-bone/80 md:text-base">
        {project.desc}
      </p>

      <p className="mt-3 text-xs text-muted md:text-sm">
        {project.tags.join(" · ")}
      </p>

      <div className="mt-4 flex flex-wrap items-start gap-x-6 gap-y-2">
        {project.github && (
          <a
            href={project.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${project.title} on GitHub`}
            data-cursor="View code"
            className="shrink-0 rounded-xs text-sm text-bone underline decoration-red/60 underline-offset-4 transition hover:text-red hover:decoration-red focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red"
          >
            GitHub <ArrowIcon />
          </a>
        )}

        {project.points.length > 0 && (
          <details className="group min-w-0 flex-1">
            <summary
              data-cursor="Expand"
              data-cursor-open="Collapse"
              className="inline-flex list-none items-center gap-1.5 rounded-xs font-display text-sm tracking-wider text-bone uppercase transition select-none hover:text-red focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red [&::-webkit-details-marker]:hidden"
            >
              <span>Key points</span>
              <span
                aria-hidden="true"
                className="text-red group-open:hidden"
              >
                +
              </span>
              <span
                aria-hidden="true"
                className="hidden text-red group-open:inline"
              >
                &minus;
              </span>
            </summary>

            <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-relaxed text-bone/80 marker:text-red">
              {project.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}
