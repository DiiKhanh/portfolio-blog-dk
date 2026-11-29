import { FileText } from "lucide-react";

const stats = [
    { value: "1+", label: "Years Coding" },
    { value: "8+", label: "Projects Shipped" },
    { value: "999+", label: "Cups of Coffee" },
];

export function About() {
    return (
        <section className="frame section-rule home-columns" id="about" tabIndex={-1} aria-labelledby="about-title">
            <div>
                <h2 id="about-title" className="eyebrow">About me</h2>
                <p className="mt-2 font-semibold">Khanh Pham</p>
                <p className="text-foreground-muted">Ho Chi Minh City, Vietnam</p>
                <a href="/PhamDuyKhanh.pdf" target="_blank" rel="noopener noreferrer" className="text-action mt-2">
                    <FileText size={16} aria-hidden="true" /> View CV
                </a>
            </div>
            <div className="reading-measure space-y-4">
                <p>
                    I&apos;m a Junior Software Engineer working across frontend, mobile and backend, with a strong
                    interest in designing robust workflows, role-based access control (RBAC) and performance-friendly
                    architectures. I&apos;m gradually expanding into DevOps (Docker, CI/CD) to better support scalable
                    systems in production. I graduated in Information Systems from the University of Information Technology
                    (UIT – VNUHCM) with a 3.5/4.0 GPA and have received multiple awards for student research and competitions.
                </p>
                <p>
                    I love turning messy real-world requirements into clear, reliable flows. For me,
                    good engineering is a balance between clean architecture, pragmatic trade-offs
                    and empathy for end users and teammates. Every project is a chance to learn,
                    communicate better and raise the bar for quality.
                </p>
                <dl className="about-stats">
                    {stats.map(({ label, value }) => (
                        <div key={label} className="flex flex-col-reverse">
                            <dt className="eyebrow">{label}</dt>
                            <dd className="text-xl font-semibold">{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}
