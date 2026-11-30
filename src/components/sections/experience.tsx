const experiences = [
    {
        company: "StackTech",
        role: "Software Engineer",
        period: "06/2025 – Present",
        description:
            "Designing and implementing CRM dashboards, wellness products (WellyTalk) and real-time communication features for thousands of users using Flutter Web and modern web technologies.",
        highlights: [
            "Architected CRM admin dashboard with Clean Architecture and BLoC",
            "Built WellyTalk – a wellness chat & content platform on top of the same stack",
            "Integrated Centrifugo and chat SDK for real-time messaging",
            "Set up automated testing with Vitest (integration) and Cypress (E2E)",
        ],
    },
    {
        company: "TGL Solutions",
        role: "Software Engineer (Fresher)",
        period: "6 months",
        description:
            "Contributed to a housing service management ecosystem with the Hinokiya mobile app and an internal admin web portal.",
        highlights: [
            "Implemented core Hinokiya App flows for repair requests and housing services",
            "Built repair request workflows with real-time status tracking",
            "Implemented push notification flows for maintenance schedules",
            "Helped design .NET 6 APIs and error-handling conventions",
        ],
    },
    {
        company: "GEEK Up",
        role: "Product Frontend Intern",
        period: "06/2024 – 08/2024",
        description:
            "Joined a cross-functional product team to deliver a skills-support platform for Gen Z using modern React tooling and agile practices.",
        highlights: [
            "Developed reusable UI components with React, Refine and React Query",
            "Participated in Design Sprints and product discovery",
            "Delivered both admin panel and end-user web experience",
        ],
    },
];

export function Experience() {
    return (
        <section className="frame section-rule home-columns" id="experience" tabIndex={-1} aria-labelledby="experience-title">
            <h2 id="experience-title" className="eyebrow">Experience</h2>
            <div className="experience-list reading-measure">
                {experiences.map(({ company, role, period, description, highlights }) => (
                    <article key={company}>
                        <p className="eyebrow">{period}</p>
                        <h3 className="text-xl font-semibold leading-tight mt-1">{company}</h3>
                        <p className="text-foreground-muted mt-1">{role}</p>
                        <p className="mt-3">{description}</p>
                        <ul className="list-disc ps-5 mt-2 space-y-1">
                            {highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                        </ul>
                    </article>
                ))}
            </div>
        </section>
    );
}
