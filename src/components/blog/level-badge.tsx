interface LevelBadgeProps {
    level: "beginner" | "intermediate" | "advanced";
}

const labels = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
};

export function LevelBadge({ level }: LevelBadgeProps) {
    return <span className="eyebrow">{labels[level]}</span>;
}
