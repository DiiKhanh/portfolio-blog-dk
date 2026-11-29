"use client";

import { useEffect, useRef, useState } from "react";

export function useCopyFeedback() {
    const [feedback, setFeedback] = useState("");
    const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(timeout.current), []);

    async function copy(text: string) {
        try {
            await navigator.clipboard.writeText(text);
            setFeedback("Copied");
        } catch {
            setFeedback("Copy failed");
        }

        clearTimeout(timeout.current);
        timeout.current = setTimeout(() => setFeedback(""), 2000);
    }

    return { copy, feedback };
}
