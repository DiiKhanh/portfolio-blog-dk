"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function BackToTop({ threshold = 300 }: { threshold?: number }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const onScroll = () => setVisible(window.scrollY > threshold);
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
        return () => window.removeEventListener("scroll", onScroll);
    }, [threshold]);

    if (!visible) return null;

    return (
        <button
            type="button"
            className="icon-control fixed bottom-3 right-3 z-20"
            onClick={() => {
                document.getElementById("main-content")?.focus({ preventScroll: true });
                window.scrollTo(0, 0);
            }}
            aria-label="Back to top"
        >
            <ArrowUp size={18} aria-hidden="true" />
        </button>
    );
}
