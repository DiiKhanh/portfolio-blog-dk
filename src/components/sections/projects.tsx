import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProjectIllustration } from "@/components/ui/project-illustration";
import { projects } from "@/lib/projects";
import "@/app/projects/project.css";

export function Projects() {
    return (
        <section className="frame section-rule" id="projects" tabIndex={-1} aria-labelledby="projects-title">
            <h2 id="projects-title" className="eyebrow">Selected work</h2>
            {projects.length === 0 && <p className="mt-3 text-foreground-muted">No projects to show yet.</p>}
            {projects.map((project) => (
                <article className="project-card" key={project.slug}>
                    <div className="project-card-copy">
                        {project.tag && <p className="eyebrow">{project.tag}</p>}
                        <h3>{project.title}</h3>
                        <p>{project.description}</p>
                        {project.tech.length > 0 && (
                            <ul className="inline-list" aria-label="Technologies" role="list">
                                {project.tech.slice(0, 3).map((tech) => <li key={tech}>{tech}</li>)}
                            </ul>
                        )}
                        <div className="action-row mt-3">
                            <Link
                                href={`/projects/${project.slug}`}
                                className="text-action cover-link"
                                aria-label={`View case study: ${project.title}`}
                            >
                                View case study <ArrowRight size={16} className="action-arrow" aria-hidden="true" />
                            </Link>
                            {project.github && (
                                <a className="text-action" href={project.github} target="_blank" rel="noopener noreferrer">
                                    Code
                                </a>
                            )}
                            {project.demo && (
                                <a className="text-action" href={project.demo} target="_blank" rel="noopener noreferrer">
                                    Demo
                                </a>
                            )}
                        </div>
                    </div>
                    <ProjectIllustration slug={project.slug} />
                </article>
            ))}
        </section>
    );
}
