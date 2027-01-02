import ArrowIcon from "@/components/ui/ArrowIcon";
import type { Project } from "@/content/portfolio";

interface ProjectPartProps {
  project: Project;
}

/** For the list of projects. On a plaque, the line of the story comes first. */
export function ProjectHeading({
  project,
  lore,
}: ProjectPartProps & { lore?: string }) {
  if (lore) {
    return (
      <div>
        <p className="flex items-baseline justify-between gap-4 text-brass">
          <span className="font-gothic text-2xl leading-none">{lore}</span>
          <span className="font-display text-lg leading-none tracking-wide">
            {project.year}
          </span>
        </p>
        <h3 className="mt-3 low:mt-2 font-display text-4xl leading-[0.92] tracking-wide text-balance text-bone uppercase xl:text-5xl">
          {project.title}
        </h3>
      </div>
    );
  }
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

/** The parts of a machine, and what each one is made of. */
function PartsList({ stack }: { stack: Project["stack"] }) {
  return (
    <dl className="mt-5 low:mt-3 border-t border-dashed border-bone/20 text-sm leading-normal">
      {stack.map(({ part, items }) => (
        <div
          key={part}
          className="grid grid-cols-[5.5rem_1fr] gap-x-3 border-b border-dashed border-bone/20 py-1.5 low:py-1"
        >
          <dt className="font-display text-base leading-[1.3125rem] tracking-wide text-brass">
            {part}
          </dt>
          <dd className="text-bone/90">{items.join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProjectBody({ project }: ProjectPartProps) {
  return (
    <div>
      <p className="text-sm leading-relaxed text-bone/80 md:text-base low:text-sm low:leading-normal">
        {project.desc}
      </p>

      <PartsList stack={project.stack} />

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
