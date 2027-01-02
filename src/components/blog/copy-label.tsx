import { Check } from "lucide-react";

/** Both labels share one grid cell, so the button keeps its width while they swap. */
export function CopyLabel({ idle, feedback }: { idle: string; feedback: string }) {
    return (
        <span className="copy-label">
            <span className="copy-idle" data-hidden={feedback ? true : undefined}>{idle}</span>
            {feedback && (
                <span className="copy-feedback">
                    {feedback === "Copied" && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                    {feedback}
                </span>
            )}
        </span>
    );
}
