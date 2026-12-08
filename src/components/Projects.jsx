import { useState } from "react";
import { PROJECTS } from "../data/content.js";

const INITIAL_PROJECT_COUNT = 2;

export default function Projects() {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded
    ? PROJECTS
    : PROJECTS.slice(0, INITIAL_PROJECT_COUNT);

  return (
    <section id="projects" className="relative bg-(--color-ink) px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="reveal">
          <span className="stamp-rotate inline-block rounded-full border border-(--color-canvas)/40 px-5 py-2 font-body text-sm text-(--color-canvas)">
            things i&apos;ve built
          </span>
          <h2 className="font-display mt-4 text-6xl font-extrabold tracking-tight text-(--color-canvas) sm:text-7xl">
            PROJECTS
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {visible.length === 0 && (
            <p className="col-span-full font-body text-(--color-canvas)/70">
              Game and website project details are in{" "}
              <a href="/blog" className="font-extrabold text-(--color-canvas) hover:underline">
                Blog
              </a>
              .
            </p>
          )}
          {visible.map((project, index) => (
            <article
              key={project.name}
              className={`rounded-sm bg-(--color-canvas) p-8 shadow-2xl ${
                index % 2 ? "-rotate-1" : "rotate-1"
              }`}
            >
              <span className="rounded-full bg-(--color-accent-soft) px-4 py-1 font-body text-xs uppercase tracking-wide text-(--color-accent-deep)">
                {project.type}
              </span>
              <h3 className="font-display mt-4 text-4xl font-extrabold text-(--color-ink)">
                {project.name}
              </h3>
              {project.image && (
                <img
                  src={project.image}
                  alt={`${project.name} preview`}
                  loading="lazy"
                  className="mt-4 h-auto w-full rounded-sm object-contain bg-(--color-accent-soft)"
                />
              )}
              {project.desc && (
                <p className="mt-3 font-body text-(--color-ink)/75">
                  {project.desc}
                </p>
              )}

              {project.builtWith && (
                <p className="mt-3 font-body text-sm text-(--color-ink)/75">
                  <span className="font-extrabold text-(--color-ink)">Built with</span> {project.builtWith}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-(--color-accent-deep) px-5 py-2.5 font-body text-sm text-(--color-canvas) transition hover:brightness-125"
                >
                  {project.playLabel || project.label} <span aria-hidden="true">↗</span>
                </a>
                {project.github && (
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-(--color-ink)/30 px-5 py-2.5 font-body text-sm text-(--color-ink) transition hover:bg-(--color-ink)/10"
                  >
                    {project.githubLabel || "GitHub repo"} <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>

              {project.goal && (
                <div className="mt-4">
                  <h4 className="font-display text-lg font-extrabold text-(--color-ink)">Goal</h4>
                  <p className="mt-1 font-body text-(--color-ink)/75">{project.goal}</p>
                </div>
              )}

              {project.whatIDid?.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-display text-lg font-extrabold text-(--color-ink)">What I Did</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-5 font-body text-(--color-ink)/75">
                    {project.whatIDid.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {project.difficulties?.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-display text-lg font-extrabold text-(--color-ink)">Difficulties and How I Solved Them</h4>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full border-collapse font-body text-sm text-(--color-ink)/75">
                      <thead>
                        <tr className="border-b border-(--color-ink)/20 text-left">
                          <th className="py-2 pr-4 font-extrabold text-(--color-ink)">Problem</th>
                          <th className="py-2 font-extrabold text-(--color-ink)">Solution</th>
                        </tr>
                      </thead>
                      <tbody>
                        {project.difficulties.map((d) => (
                          <tr key={d.problem} className="border-b border-(--color-ink)/10 align-top">
                            <td className="py-2 pr-4">{d.problem}</td>
                            <td className="py-2">{d.solution}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {project.learned?.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-display text-lg font-extrabold text-(--color-ink)">What I Learned</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-5 font-body text-(--color-ink)/75">
                    {project.learned.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}


            </article>
          ))}
        </div>

        {PROJECTS.length > INITIAL_PROJECT_COUNT && (
          <div className="mt-10 text-center">
            <button
              onClick={() => setExpanded(!expanded)}
              className="rounded-full border border-(--color-canvas)/50 px-6 py-3 font-body text-sm text-(--color-canvas) transition hover:bg-(--color-canvas)/10"
            >
              {expanded ? "See less" : "See more"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
