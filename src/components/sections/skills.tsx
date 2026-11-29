const skillCategories = [
    {
        title: "Languages",
        skills: ["JavaScript", "TypeScript", "Golang (Gin, Gorm)", "C# (.NET 6)", "Python"],
    },
    {
        title: "Frontend & Mobile",
        skills: ["Next.js", "React", "React Native", "Flutter (Clean Architecture, BLoC)"],
    },
    {
        title: "Backend & Databases",
        skills: ["RESTful APIs", "Golang APIs", "PostgreSQL", "MongoDB", "SQL Server"],
    },
    {
        title: "DevOps & QA",
        skills: ["Docker", "Docker Compose", "Nginx (Reverse Proxy)", "GitHub Actions (CI/CD)", "Vitest", "Cypress"],
    },
];

export function Skills() {
    return (
        <section className="frame section-rule home-columns" id="skills" tabIndex={-1} aria-labelledby="skills-title">
            <h2 id="skills-title" className="eyebrow">Skills</h2>
            <div className="skill-groups">
                {skillCategories.map(({ title, skills }) => (
                    <div key={title}>
                        <h3 className="font-semibold">{title}</h3>
                        <ul className="inline-list" role="list">
                            {skills.map((skill) => <li key={skill}>{skill}</li>)}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}
