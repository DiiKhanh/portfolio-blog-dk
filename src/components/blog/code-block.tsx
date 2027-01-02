"use client";

import { highlight } from "sugar-high";
import { CopyLabel } from "./copy-label";
import { useCopyFeedback } from "./use-copy-feedback";

interface CodeBlockProps {
    children: string;
    language?: string;
    filename?: string;
}

export function CodeBlock({ children, language = "tsx", filename }: CodeBlockProps) {
    const { copy, feedback } = useCopyFeedback();
    const rawCode = typeof children === "string" ? children : String(children ?? "");
    const label = filename || language;

    return (
        <div className="code-block">
            <div className="code-header">
                <span className="eyebrow">{label}</span>
                <button type="button" className="quiet-control" aria-label="Copy code" onClick={() => copy(rawCode.trim())}>
                    <CopyLabel idle="Copy" feedback={feedback} />
                </button>
                <span className="sr-only" role="status">{feedback}</span>
            </div>
            <pre tabIndex={0} aria-label={`${label} code`}>
                <code className={`language-${language}`} dangerouslySetInnerHTML={{ __html: highlight(rawCode) }} />
            </pre>
        </div>
    );
}
