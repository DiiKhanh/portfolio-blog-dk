import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Github } from "lucide-react";
import { CaseStudyBody } from "@/components/ui/case-study";
import { ProjectIllustration } from "@/components/ui/project-illustration";
import { getProjectBySlug, projects } from "@/lib/projects";
import "../project.css";

const SITE_URL = "https://portfolio-blog-dk.vercel.app";

type ProjectPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export function generateStaticParams() {
  return projects.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  const projectUrl = `${SITE_URL}/projects/${slug}`;

  return {
    title: project.title,
    description: project.description,
    keywords: project.tech,
    openGraph: {
      title: `${project.title} | Khanh Pham`,
      description: project.description,
      url: projectUrl,
      type: "article",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: project.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: project.title,
      description: project.description,
      images: ["/og-image.png"],
    },
    alternates: {
      canonical: projectUrl,
    },
  };
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) notFound();

  const hasDetails = Boolean(project.role || project.context || project.tech.length);
  const companion = project.companion && getProjectBySlug(project.companion.slug);

  return (
    <main id="main-content" tabIndex={-1} className="frame case-page">
      <Link href="/#projects" className="text-action">
        <ArrowLeft size={16} aria-hidden="true" /> Back to work
      </Link>

      <article>
        <header className="case-header">
          <p className="eyebrow">{project.tag || "Case study"}</p>
          <h1 className="display-heading case-title">{project.title}</h1>
          <p className="lede">{project.description}</p>
          {(project.role || project.context) && (
            <dl className="case-header-facts" aria-label="Project ownership and context">
              {project.role && (
                <div>
                  <dt className="eyebrow">Role</dt>
                  <dd>{project.role}</dd>
                </div>
              )}
              {project.context && (
                <div>
                  <dt className="eyebrow">Context</dt>
                  <dd>{project.context}</dd>
                </div>
              )}
            </dl>
          )}
          {project.companion && companion && (
            <p className="case-companion reading-measure">
              {project.companion.lead}{" "}
              <Link href={`/projects/${companion.slug}`}>{companion.title}</Link>.
            </p>
          )}
          {project.labLead && (
            <p className="case-companion reading-measure">
              {project.labLead}{" "}
              <Link href="/lab" prefetch={false}>Lab</Link>.
            </p>
          )}
          {(project.demo || project.github) && (
            <div className="action-row mt-3">
              {project.demo && (
                <a className="filled-action" href={project.demo} target="_blank" rel="noopener noreferrer">
                  View live demo <ExternalLink size={16} aria-hidden="true" />
                </a>
              )}
              {project.github && (
                <a className="text-action" href={project.github} target="_blank" rel="noopener noreferrer">
                  View code <Github size={16} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </header>

        {project.caseStudy ? (
          <CaseStudyBody
            caseStudy={project.caseStudy}
            overview={project.longDescription}
            highlights={project.highlights}
            tech={project.tech}
          />
        ) : (
          <>
            <div className="case-illustration">
              <ProjectIllustration slug={project.slug} />
            </div>

            <div className={hasDetails ? "case-body case-body-with-details" : "case-body"}>
              <div className="reading-measure">
                <h2>Project overview</h2>
                <p className="mt-2">{project.longDescription}</p>
                {project.highlights.length > 0 && (
                  <>
                    <h2 className="mt-6">What I contributed</h2>
                    <ul className="mt-2 list-disc ps-5 space-y-1.5">
                      {project.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                    </ul>
                  </>
                )}
              </div>

              {hasDetails && (
                <aside className="case-details" aria-label="Project details">
                  <dl>
                    {project.tech.length > 0 && (
                      <div>
                        <dt className="eyebrow">Technologies</dt>
                        <dd>
                          <ul className="inline-list" role="list">
                            {project.tech.map((tech) => <li key={tech}>{tech}</li>)}
                          </ul>
                        </dd>
                      </div>
                    )}
                  </dl>
                </aside>
              )}
            </div>
          </>
        )}
      </article>
      <div className="case-closing">
        <Link href="/services" className="text-action">See services</Link>
      </div>
    </main>
  );
}
