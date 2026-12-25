import type { CSSProperties } from "react";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import type { CaseFigure, CaseStudy } from "@/lib/projects";

type ThemedFigureProps = {
    figure: CaseFigure;
    className?: string;
    sizes: string;
};

function ThemedFigure({ figure, className, sizes }: ThemedFigureProps) {
    const variants = figure.darkSrc
        ? [
              { src: figure.src, theme: "case-figure-light" },
              { src: figure.darkSrc, theme: "case-figure-dark" },
          ]
        : [{ src: figure.src, theme: "" }];

    return (
        <figure
            className={className ? `case-figure ${className}` : "case-figure"}
            style={{ "--figure-width": `${figure.width}px` } as CSSProperties}
        >
            <div className="case-figure-frame">
                {variants.map(({ src, theme }) => (
                    <a key={src} href={src} className={theme || undefined} target="_blank" rel="noopener noreferrer">
                        <Image src={src} alt={figure.alt} width={figure.width} height={figure.height} sizes={sizes} />
                    </a>
                ))}
            </div>
            <figcaption>
                {figure.src.endsWith(".svg") && (
                    <span className="eyebrow case-figure-hint">Scroll sideways to see the whole diagram</span>
                )}
                {figure.caption}
            </figcaption>
        </figure>
    );
}

type CaseStudyBodyProps = {
    caseStudy: CaseStudy;
    overview: string;
    highlights: string[];
    tech: string[];
};

export function CaseStudyBody({ caseStudy, overview, highlights, tech }: CaseStudyBodyProps) {
    const { problem, constraints, decisions, architecture, ui, sections, outcome, evidenceLinks } = caseStudy;
    const portraitUi = ui?.every((figure) => figure.height > figure.width);

    return (
        <>
            <div className={tech.length > 0 ? "case-body case-body-with-details" : "case-body"}>
                <div className="reading-measure">
                    <h2>Overview</h2>
                    <p className="mt-2">{overview}</p>
                    <h2 className="mt-6">Problem</h2>
                    <p className="mt-2">{problem}</p>
                    {constraints && constraints.length > 0 && (
                        <>
                            <h3 className="case-subheading">Constraints</h3>
                            <ul className="mt-2 list-disc ps-5 space-y-1.5">
                                {constraints.map((constraint) => <li key={constraint}>{constraint}</li>)}
                            </ul>
                        </>
                    )}
                </div>

                {tech.length > 0 && (
                    <aside className="case-details" aria-label="Project details">
                        <dl>
                            <div>
                                <dt className="eyebrow">Technologies</dt>
                                <dd>
                                    <ul className="inline-list" role="list">
                                        {tech.map((item) => <li key={item}>{item}</li>)}
                                    </ul>
                                </dd>
                            </div>
                        </dl>
                    </aside>
                )}
            </div>

            {decisions && decisions.length > 0 && (
                <section className="case-section" aria-labelledby="case-decisions">
                    <h2 id="case-decisions">Approach and decisions</h2>
                    <ol className="case-decisions" role="list">
                        {decisions.map((item) => (
                            <li key={item.title} className="reading-measure">
                                <h3>{item.title}</h3>
                                <p className="mt-2">{item.decision}</p>
                                <dl className="case-decision-facts">
                                    <div>
                                        <dt className="eyebrow">Why</dt>
                                        <dd>{item.rationale}</dd>
                                    </div>
                                    <div>
                                        <dt className="eyebrow">Trade-off</dt>
                                        <dd>{item.tradeOff}</dd>
                                    </div>
                                </dl>
                            </li>
                        ))}
                    </ol>
                </section>
            )}

            {architecture && (
                <section className="case-section" aria-labelledby="case-architecture">
                    <h2 id="case-architecture">Architecture</h2>
                    <ThemedFigure figure={architecture} className="case-figure-wide" sizes="(max-width: 42rem) 40rem, 62rem" />
                </section>
            )}

            {ui && ui.length > 0 && (
                <section className="case-section" aria-labelledby="case-ui">
                    <h2 id="case-ui">Product UI</h2>
                    <div className={portraitUi ? "case-gallery case-gallery-portrait" : "case-gallery"}>
                        {ui.map((figure) => (
                            <ThemedFigure
                                key={figure.src}
                                figure={figure}
                                sizes={portraitUi ? "(max-width: 42rem) 18rem, 20rem" : "(max-width: 42rem) 100vw, 31rem"}
                            />
                        ))}
                    </div>
                </section>
            )}

            {sections?.map((section) => (
                <section key={section.heading} className="case-section">
                    <div className="reading-measure">
                        <h2>{section.heading}</h2>
                        {section.paragraphs.map((paragraph) => <p key={paragraph} className="mt-2">{paragraph}</p>)}
                    </div>
                    {section.figures?.map((figure) => (
                        <ThemedFigure key={figure.src} figure={figure} className="case-figure-wide" sizes="(max-width: 42rem) 44rem, 62rem" />
                    ))}
                </section>
            ))}

            {(highlights.length > 0 || outcome) && (
                <section className="case-section">
                    <div className="reading-measure">
                        {highlights.length > 0 && (
                            <>
                                <h2>What I contributed</h2>
                                <ul className="mt-2 list-disc ps-5 space-y-1.5">
                                    {highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                                </ul>
                            </>
                        )}
                        {outcome && (
                            <>
                                <h2 className={highlights.length > 0 ? "mt-6" : undefined}>
                                    {outcome.heading ?? "What shipped and was validated"}
                                </h2>
                                <ul className="mt-2 list-disc ps-5 space-y-1.5">
                                    {outcome.validated.map((item) => <li key={item}>{item}</li>)}
                                </ul>
                                {outcome.limits && outcome.limits.length > 0 && (
                                    <>
                                        <h3 className="case-subheading">Limits</h3>
                                        <ul className="mt-2 list-disc ps-5 space-y-1.5">
                                            {outcome.limits.map((limit) => <li key={limit}>{limit}</li>)}
                                        </ul>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </section>
            )}

            {evidenceLinks && evidenceLinks.length > 0 && (
                <section className="case-section" aria-labelledby="case-evidence">
                    <h2 id="case-evidence">Verified artifacts</h2>
                    <ul className="case-evidence" role="list">
                        {evidenceLinks.map((link) => (
                            <li key={link.href}>
                                <a href={link.href} target="_blank" rel="noopener noreferrer">
                                    {link.label}
                                    <ExternalLink size={14} aria-hidden="true" />
                                </a>
                                {link.note && <p>{link.note}</p>}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}
