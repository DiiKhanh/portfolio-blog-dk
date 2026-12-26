export type CaseFigure = {
  /** Light-theme image under `public/`. */
  src: string;
  /** Dark-theme variant, shown instead of `src` when the dark theme is active. */
  darkSrc?: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

export type CaseDecision = {
  title: string;
  decision: string;
  rationale: string;
  tradeOff: string;
};

export type CaseSection = {
  heading: string;
  paragraphs: string[];
  /** Full-width figures placed after the paragraphs, such as result plots. */
  figures?: CaseFigure[];
};

export type EvidenceLink = {
  label: string;
  href: string;
  note?: string;
};

/**
 * Optional evidence-led case study. Projects without it keep the overview and
 * contribution layout.
 */
export type CaseStudy = {
  problem: string;
  constraints?: string[];
  decisions?: CaseDecision[];
  architecture?: CaseFigure;
  ui?: CaseFigure[];
  /** Narrative sections placed after the product UI, such as a second service. */
  sections?: CaseSection[];
  outcome?: {
    /** Replaces the default heading when nothing has shipped. */
    heading?: string;
    validated: string[];
    limits?: string[];
  };
  evidenceLinks?: EvidenceLink[];
};

export type Project = {
  slug: string;
  title: string;
  tag?: string;
  context?: string;
  role?: string;
  description: string;
  longDescription: string;
  highlights: string[];
  tech: string[];
  image: string;
  github?: string;
  demo?: string;
  span?: string;
  /** Another version of the same work: one sentence that ends with a link to it. */
  companion?: { slug: string; lead: string };
  /** Text before the link to the Lab, for a project with a scene there. */
  labLead?: string;
  caseStudy?: CaseStudy;
};

export const projects: Project[] = [
  {
    slug: "worklane",
    title: "Worklane",
    tag: "Personal project • Self-hosted",
    context: "Solo side project, Aug–Nov 2026",
    role: "Owner: designed, reviewed and operated the system",
    description:
      "Tenant-scoped OTP platform with a Template Studio and a short-link service, self-hosted on a single k3s node.",
    longDescription:
      "Worklane is a small verification service in the spirit of Twilio Verify. A tenant's app calls one API to send an email passcode and another to verify it, while delivery, rate limits, message templates and request history stay in the platform. It runs as five Go services behind a Traefik gateway, with Kafka (Redpanda) between the API and its delivery workers, Redis for short-lived state and MySQL for durable records. A Next.js dashboard covers the operator side: an overview, request history, delivery logs, a Template Studio for versioned email templates, and a Links page for the second service, a tenant-scoped short-link service.",
    highlights: [
      "Designed the service boundaries, event contracts, data model and the k3s deployment, and approved the specs and decision records the work followed",
      "Implementation was done with AI coding agents under my review: I scoped the changes and reviewed them before they merged, with CI as the gate",
      "Operated production myself: rollouts with pinned images, the Cloudflare Tunnel and gateway setup, alerting, and the dated verification runs listed below",
    ],
    tech: ["Go", "Kafka (Redpanda)", "Redis", "MySQL", "Next.js", "k3s", "Traefik"],
    image: "/og-image.png",
    github: "https://github.com/DiiKhanh/worklane",
    caseStudy: {
      problem:
        "Apps that sign people in by email need the same plumbing: generate a code, deliver it, accept it once, and stop guessing and resend abuse. I wanted that as a multi-tenant API, where an app sends one request and gets a request ID back, and the platform owns delivery, limits, templates and history.",
      constraints: [
        "One person designing, reviewing and operating everything",
        "A single self-hosted node: a k3s VM on a personal laptop, reachable only through a Cloudflare Tunnel",
        "Free-tier email delivery through Resend, with real SMS left out of scope",
        "Every API key, OTP request and short link scoped to one tenant",
      ],
      decisions: [
        {
          title: "Accept the request, deliver it asynchronously",
          decision:
            "The API stores a salted hash of the code in Redis with a TTL, writes an audit row, publishes otp.requested to Kafka and returns 202 with a request ID. A separate dispatcher renders the active template, sends the email and records the outcome.",
          rationale:
            "A slow or failing email provider never holds an API request open. The API and the dispatcher deploy separately and share only the event contract and the database schema.",
          tradeOff:
            "Callers learn the delivery result later, from request history, not from the send response. A provider failure is terminal: it is logged, the request is marked failed and the event goes to a dead-letter topic that nothing replays yet. Infrastructure errors are redelivered, so delivery is at least once.",
        },
        {
          title: "Keep a code's limits fixed under concurrent guesses",
          decision:
            "Verification reserves an attempt in Redis before comparing the code. A Lua script counts the attempt with SET … KEEPTTL, so the code keeps the expiry it was issued with, and requests beyond the cap are rejected without a comparison.",
          rationale:
            "An earlier version re-saved the record with a fresh TTL on every wrong guess, which restarted the code's lifetime, and two concurrent guesses could both pass the attempt check before either was counted.",
          tradeOff:
            "Every comparison spends an attempt, including a correct code on the last allowed try, and verification now relies on a Redis script instead of plain reads and writes.",
        },
      ],
      architecture: {
        src: "/projects/worklane/architecture-light.svg",
        darkSrc: "/projects/worklane/architecture-dark.svg",
        width: 1336,
        height: 730,
        alt: "Worklane architecture. Tenant apps, the dashboard on Vercel and link visitors reach Traefik on a single k3s node through a Cloudflare Tunnel. Traefik routes to otp-api, auth-svc and link-svc; otp-api and link-svc check API keys with auth-svc. otp-api publishes otp.requested to Redpanda, and otp-dispatcher consumes it and sends email through Resend. link-svc publishes link.clicked, which link-dispatcher stores. Redis holds codes and limits, one MySQL holds the identity and OTP databases, and a separate MySQL holds links. SMS is shown as deferred.",
        caption:
          "Current OTP and Link topology in production, drawn from the repository's architecture notes and k3s manifests. Dashed lines are asynchronous events.",
      },
      ui: [
        {
          src: "/projects/worklane/overview-light.png",
          darkSrc: "/projects/worklane/overview-dark.png",
          width: 1440,
          height: 900,
          alt: "Worklane dashboard Overview with sent, verify rate, failed and p50 latency cards, a 24-hour volume chart, a requested-delivered-verified funnel and recent activity.",
          caption: "Overview: rolling 24-hour stats, the delivery funnel and recent requests. Local demo stack, synthetic data.",
        },
        {
          src: "/projects/worklane/requests-light.png",
          darkSrc: "/projects/worklane/requests-dark.png",
          width: 1440,
          height: 900,
          alt: "OTP requests table with state filters, masked recipients, channel, state badges and creation times.",
          caption: "OTP requests: every code issued for the tenant, with recipients masked at rest. Local demo stack, synthetic data.",
        },
        {
          src: "/projects/worklane/template-studio-light.png",
          darkSrc: "/projects/worklane/template-studio-dark.png",
          width: 1440,
          height: 900,
          alt: "Template Studio editor for the email template, with subject and body fields, a rendered preview and version history.",
          caption: "Template Studio: edit a version, preview it through the delivery renderer, and publish or roll back. Local demo stack, synthetic data.",
        },
        {
          src: "/projects/worklane/links-light.png",
          darkSrc: "/projects/worklane/links-dark.png",
          width: 1440,
          height: 900,
          alt: "Link detail with total clicks, a 14-day clicks chart and recent visits showing referrer and device.",
          caption: "Links: a short link's recorded clicks over 14 UTC days and its recent visits. Local demo stack, synthetic data.",
        },
      ],
      sections: [
        {
          heading: "Second service: Link",
          paragraphs: [
            "Link reuses the same login, API keys, gateway and dashboard. A tenant creates a short link, copies it and can disable it permanently, and a public visitor's GET is answered with a redirect. Each link's detail shows recorded clicks over the last 14 days and recent visits, which keep only the time, the referring origin and a device category.",
            "The main decision is recorded in ADR 0001: redirects never wait for analytics. The redirect handler puts a click event on a bounded in-process queue and answers straight away, and a separate dispatcher stores clicks from Kafka. The cost is that click totals are approximate. Events can be lost when the queue overflows or the broker is down, and counted twice on redelivery. Exact counting would need its own design.",
            "The isolated-stack verification tested that choice. With the broker stopped, 641 redirect requests over eight seconds all returned 302 to the right destination, while the dropped-event counters rose.",
            "Rate limiting taught a deployment lesson. Locally, the gateway limits redirects per connecting IP. In production every request reaches Traefik from the tunnel connector on the same host, so that key would put every visitor in one bucket. The production route keys the limit on the CF-Connecting-IP header instead, which is only trustworthy while the tunnel stays the sole way in.",
          ],
        },
      ],
      outcome: {
        validated: [
          "Production, 2026-11-15: a real email passcode was received and accepted once, and reuse, a wrong code and expiry were rejected, on one operator test tenant",
          "Production, 2026-11-15: a Template Studio edit was published, received by email and then rolled back to the original version",
          "CI on every pull request: backend build, vet and tests, dashboard typecheck, lint, tests and build, and a full-stack email test against MailHog",
          "Integration test: twelve concurrent wrong guesses against a real Redis, with a cap of three, produce exactly three comparisons",
          "Link: deployed to production and smoke-tested on 2026-11-28",
        ],
        limits: [
          "It has no real users. All production checks used one test tenant and my own mailbox, so the dashboard numbers from those runs describe test traffic only.",
          "Real SMS is deferred. A Twilio adapter exists and has only run against Twilio test credentials.",
          "Backups and restore are deferred and have not been verified.",
          "The host does not run continuously, so the public API and short links are often offline. There is no live demo for that reason.",
          "Link is deployed and smoke-tested but not in real use yet.",
        ],
      },
      evidenceLinks: [
        {
          label: "Source code",
          href: "https://github.com/DiiKhanh/worklane",
          note: "Public repository with the services, dashboard, migrations and deploy manifests",
        },
        {
          label: "Email OTP milestone readiness",
          href: "https://github.com/DiiKhanh/worklane/blob/cdc41c75ba44444d816459f260abe2926eedc3e4/docs/roadmap/2026-11-15-issue-10-milestone-readiness.md",
          note: "Dated production evidence register and the deferred checks",
        },
        {
          label: "ADR 0001: redirects over complete click accounting",
          href: "https://github.com/DiiKhanh/worklane/blob/cdc41c75ba44444d816459f260abe2926eedc3e4/docs/adr/0001-link-redirects-and-best-effort-analytics.md",
        },
        {
          label: "Link Service MVP verification",
          href: "https://github.com/DiiKhanh/worklane/blob/cdc41c75ba44444d816459f260abe2926eedc3e4/docs/verification/link-service-mvp.md",
          note: "Isolated-stack checks, including the broker outage",
        },
        {
          label: "Fixed code expiry across wrong guesses (#21)",
          href: "https://github.com/DiiKhanh/worklane/commit/9e56f5105107600517383888364e59d0cc97bffd",
        },
        {
          label: "Attempt reservation before comparing codes (#24)",
          href: "https://github.com/DiiKhanh/worklane/commit/cdc41c75ba44444d816459f260abe2926eedc3e4",
          note: "Includes the concurrent-guess integration test",
        },
        {
          label: "Architecture notes",
          href: "https://github.com/DiiKhanh/worklane/blob/cdc41c75ba44444d816459f260abe2926eedc3e4/docs/architecture.md",
        },
      ],
    },
  },
  {
    slug: "neural-parking-rebuild",
    title: "Neural Parking Rebuild",
    tag: "Personal project • Rebuild",
    context: "Solo project, Dec 2026",
    role: "Owner: directed the rebuild",
    description:
      "Solo rebuild of a parking gate check-in: an iPhone app that keeps confirmed movements through an outage, a gate API that records each one once, and plate-detector experiments.",
    longDescription:
      "An assisted check-in system for a parking gate, which I am rebuilding on my own from our 2024 capstone. An operator captures or types a plate in a SwiftUI app on iPhone, chooses entry or exit and confirms. A FastAPI service backed by PostgreSQL owns parking sessions and occupancy. Apple Vision suggests the plate from the on-screen guide, and a separate lab trains a small plate detector on synthetic scenes.",
    highlights: [
      "Scoped the rebuild and built it in slices, each merged as its own pull request: gate API, iPhone client, Vision baseline and detector lab",
      "Compared two check-in designs as prototypes, then combined them: a viewfinder for capture, tickets for review and receipts",
      "Implementation was done with AI coding agents under my direction",
      "Had the detector's decision rule written down before any training run, kept the failed verdict it gave, then ran a second experiment against the same rule",
    ],
    tech: ["SwiftUI", "FastAPI", "PostgreSQL", "SwiftData", "Apple Vision", "PyTorch"],
    image: "/og-image.png",
    companion: { slug: "neural-parking", lead: "The 2024 team capstone this started from is described on its own page:" },
    caseStudy: {
      problem:
        "A gate has to record each vehicle once, even when the connection drops between the operator's tap and the server's reply. The operator also has to keep working while the server is unreachable. And a plate read by a camera can be wrong, so a reading alone should never open or close a parking session.",
      constraints: [
        "One person on the whole rebuild",
        "Synthetic data only: no real vehicles or plates, and the drawn plates used for recognition carry province code 00, which is not issued",
        "No model training on my own machine: the detector trains on a rented Colab T4 under a compute-unit limit",
      ],
      decisions: [
        {
          title: "Make every gate command safe to send again",
          decision:
            "Each confirmed movement gets a UUID, sent as its Idempotency-Key. In one transaction the API locks the lot row, looks for a stored result under that key and, if there is none, applies the open-session and capacity rules and stores the outcome. A repeat returns the first outcome, accepted or rejected, and the same key with a different payload is refused.",
          rationale:
            "After a lost reply the phone cannot know whether the vehicle was recorded. With one stored result per key it can simply ask again. The lot lock also settles two writers racing for the last space.",
          tradeOff:
            "Commands for one lot are processed one at a time. A rejection is stored too, so an entry refused because the lot was full stays refused on replay after a space frees up, and the operator has to confirm a new command. Nothing prunes the stored results yet.",
        },
        {
          title: "Save first, then replay in order",
          decision:
            "A confirmed movement is written to SwiftData with its plate, action, UUID, destination and queue position before any request starts. The app sends the oldest pending command and holds the rest behind it until the API accepts or rejects it. A timeout, cut-off reply or server error keeps it pending under the same UUID, and the app retries while it is open and when it returns to the foreground.",
          rationale:
            "An exit confirmed after an entry has to arrive after it, and saving before sending means a relaunch does not lose what the operator confirmed.",
          tradeOff:
            "One command that cannot get through holds up every command behind it. Nothing is replayed while the app is closed. Offline, the lot map shows the last occupancy the server confirmed, marked as stale, not a local estimate.",
        },
        {
          title: "Suggest the plate, let the operator confirm it",
          decision:
            "Apple Vision reads only the guide region of a still and fills the plate editor. Look-alike characters, disagreeing candidates and low confidence are flagged and never replaced. Nothing is sent until the operator has reviewed the ticket and confirmed it.",
          rationale:
            "A wrong plate would open or close a session for the wrong vehicle, and a silent correction would hide that the reading was doubtful.",
          tradeOff:
            "Every vehicle costs a review and a confirmation, even when the reading is right. The server records each movement as manual, so it cannot tell a suggested plate from a typed one. Only the app's local run log keeps that.",
        },
      ],
      architecture: {
        src: "/projects/neural-parking-rebuild/architecture-light.svg",
        darkSrc: "/projects/neural-parking-rebuild/architecture-dark.svg",
        width: 960,
        height: 536,
        alt: "Neural Parking rebuild architecture. In the iPhone app, a camera still cropped to the on-screen guide goes to Apple Vision, which suggests a plate; the operator confirms it and the command is saved in a SwiftData queue. The queue sends it with an Idempotency-Key to a FastAPI gate API on a Mac on the local network, backed by PostgreSQL, and receives an event ID or rejection and the lot state. A separate detector lab that is not in the app generates synthetic scenes, trains on a Colab T4 and scores held-out scenes against the fixed guide.",
        caption: "Drawn from the app and API code. The detector lab is not connected to the app.",
      },
      ui: [
        {
          src: "/projects/neural-parking-rebuild/suggestion-light.png",
          darkSrc: "/projects/neural-parking-rebuild/suggestion-dark.png",
          width: 1206,
          height: 2622,
          alt: "Plate check-in screen while offline. A drawn plate sits in the camera guide, the suggested plate 00001234 is in the editor, and a warning asks to check character 3, read as 0, which looks like O or D.",
          caption: "A suggestion with a doubtful character flagged for the operator. iOS simulator, synthetic plate.",
        },
        {
          src: "/projects/neural-parking-rebuild/queued-light.png",
          darkSrc: "/projects/neural-parking-rebuild/queued-dark.png",
          width: 1206,
          height: 2622,
          alt: "Gate screen after a relaunch, with the entry for TEST249 under Pending actions, a lot map showing 23 spaces free marked Stale occupancy with its last confirmed time, and the committed entry for TEST248 in Gate history.",
          caption: "After a relaunch during an outage: the queued entry is still there and occupancy is marked stale. iOS simulator, synthetic plates.",
        },
        {
          src: "/projects/neural-parking-rebuild/replayed-light.png",
          darkSrc: "/projects/neural-parking-rebuild/replayed-dark.png",
          width: 1206,
          height: 2622,
          alt: "Gate receipt for the entry of TEST249, marked Committed, with the event ID returned by the API and an Online status.",
          caption: "Once the API is back, the same command is acknowledged with its event ID. iOS simulator, synthetic plate.",
        },
      ],
      sections: [
        {
          heading: "Detector: first experiment",
          paragraphs: [
            "The app locates a plate only through a fixed guide that the operator aims. This experiment asked whether a small detector, trained from scratch on generated scenes, finds the plate's position better than that guide. The network has 638,261 parameters and was trained for 60 epochs on a Colab T4, then scored once on 900 plates and 300 images without a plate, on four surfaces that training and tuning never used.",
            "The decision rule was fixed before any training run. To count as better, the detector had to find more plates than the guide on each of three plate layouts, and more than the best single fixed box over all plates. It also had to keep about as many plates whole as the guide, and keep the 95% upper bound of its false-positive rate at 5% or less, which allows up to 7 of 300.",
            "On the held-out scenes it found 875 of 900 plates at an overlap (IoU) of 0.5 or more, against 263 for the guide and 535 for the best fixed box. By layout that is 286, 295 and 294 of 300 for long car, short car and motorcycle plates, against the guide's 15, 160 and 88. The guide is loose by design and still kept 724 plates whole, against 896 for the detector. But the detector also returned a box on 19 of 300 images without a plate: 6.3%, with a 95% interval of 4.1 to 9.7. That fails the last check, so this detector is not shown to be better than the guide.",
            "All 25 missed plates and 12 of the 19 false boxes are on one held-out surface, a hazard barrier with bold diagonal stripes unlike any training surface. That shows where it fails and does not change the verdict.",
          ],
          figures: [
            {
              src: "/projects/neural-parking-rebuild/detector-failures.png",
              width: 1536,
              height: 564,
              alt: "Eight held-out failures from the first experiment. Top row: four missed plates on a yellow and black striped barrier, three with no detector box and one with a box far larger than the plate. Bottom row: four boxes on images without a plate, around a blue panel on stripes, a vent on wire mesh and two EXIT signs.",
              caption: "First experiment: the four misses with the least overlap (top) and the first four false boxes by item number (bottom). Green is the exact box, red the detector's, white the guide.",
            },
          ],
        },
        {
          heading: "Detector: second experiment",
          paragraphs: [
            "That failure is why there is a second run. The same network was trained again from scratch, with seven bold surfaces such as stripes, chevrons and checks added to the first nine and three more to those used to choose the threshold. It was scored once on four new ones: waves, graffiti, stacked tyres and bark. It found 898 of 900 plates, against 244 for the guide on these scenes, and returned 5 false boxes in 300 images without a plate, where at most 7 are allowed. It passes every check of the same rule, so on these scenes it is better than the guide.",
            "The new surfaces do not get all the credit. Before the run, the threshold choice was also made stricter, letting through 1% of the tuning images without a plate instead of 2%, and the training set grew from 6,400 to 7,040 images. At the old 2% cut the second detector returns 7 false boxes, exactly the limit.",
            "It still fails in places. Both missed plates have a panel touching or nearly touching them, which the box took in, and two of the false boxes are confident ones on signs with dark lettering.",
            "The result covers synthetic scenes only, with one training seed and surfaces chosen by hand. The detector reads no characters, is not in the app, and has not seen a photograph, a real plate or a phone.",
          ],
        },
      ],
      outcome: {
        heading: "What is validated",
        validated: [
          "Gate API integration tests against PostgreSQL: a replay returns the original outcome, a changed payload under the same key conflicts, two writers racing for the last space get one acceptance and one rejection, and a failed commit rolls back every write",
          "Simulator run with the real app, API and database: an entry confirmed offline survived a relaunch, its first reply was cut short after the database commit, and the replay under the same key returned the same event ID with one event stored",
          "Swift unit tests cover the queue and the plate-reading rules, and run Apple Vision on drawn plates",
          "Detector: two experiments on 2026-12-25, each scored once on held-out scenes, with the recall, whole-plate and false-positive counts recounted from the saved predictions by a separate script",
        ],
        limits: [
          "No measurement on a physical iPhone yet, so how often Apple Vision suggests the right plate is unknown. Simulator readings of drawn plates say nothing about camera accuracy.",
          "No real plates, no live gate and no production use.",
          "The API has no authentication and is meant for a trusted local network with synthetic data.",
          "The detector is better than the guide only in the second experiment's synthetic scenes. It reads no characters, is not in the app and has not seen a photograph, a real plate or a phone.",
        ],
      },
    },
  },
  {
    slug: "neural-parking",
    title: "Neural Parking",
    tag: "Graduation Thesis • Computer Vision",
    context: "UIT – VNUHCM capstone project",
    role: "Full-stack engineer owning backend, mobile app & deployment",
    description:
      "Smart parking management system that uses license-plate recognition and sensors to keep track of free slots in real time.",
    longDescription:
      "Neural Parking replaces manual, error-prone parking checks with a computer-vision-driven system. Cameras capture license plates at the gate, YOLOv8 detects and recognizes them, and a Python Flask backend coordinates slot availability, billing logic and audit trails. Operators use a React Native app to see real-time capacity, resolve incidents and search vehicle history, while infrastructure is packaged with Docker and routed via Nginx for reproducible deployments.",
    highlights: [
      "Designed Python Flask APIs to orchestrate license-plate recognition, slot status and billing rules",
      "Built operator-facing React Native app for live capacity view and incident resolution",
      "Implemented YOLOv8 inference pipeline via Flask service and integrated with main backend",
      "Containerized services with Docker and configured Nginx for routing and static assets",
    ],
    tech: ["React Native", "Flask", "YOLOv8", "Docker", "Nginx"],
    image: "/og-image.png",
    github: "",
    demo: "",
    span: "span-2",
    companion: {
      slug: "neural-parking-rebuild",
      lead: "This page describes the 2024 team capstone; my later solo rebuild is on its own page:",
    },
    labLead: "A 3D simulation of the bay sensors, with invented data, is in the",
  },
  {
    slug: "taseven",
    title: "Taseven",
    tag: "Team Lead • Real-time Operations",
    context: "Student product, 4-person team",
    role: "Led product scope, mobile app and real-time features",
    description:
      "Task management and real-time event tracking app for field teams with routes on Google Maps and a live activity feed.",
    longDescription:
      "Taseven helps field teams and managers stay aligned. Managers can plan routes on a map, assign tasks to on-site staff and monitor updates through a unified activity feed. I focused on the mobile experience: designing flows for check-ins, status updates and geolocation tracking, then implementing them with React Native, Express and MongoDB. Firebase powers low-latency sync and notifications so that changes feel instant across devices.",
    highlights: [
      "Co-designed end-to-end flows for planning routes, assigning tasks and reviewing outcomes",
      "Implemented React Native app with location tracking and in-app task status updates",
      "Integrated Google Maps for route visualisation and Firebase for real-time event syncing",
      "Collaborated with teammates on API design, data modelling and release cadence",
    ],
    tech: ["React Native", "Express", "MongoDB", "Firebase", "Google Maps API"],
    image: "/og-image.png",
    github: "",
    demo: "",
    span: "",
  },
  {
    slug: "housing-service-portal",
    title: "Housing Service Management Portal",
    tag: "Production • Hinokiya Ecosystem",
    context: "TGL Solutions client project",
    role: "Frontend engineer for internal operations portal",
    description:
      "Admin portal for support staff to manage housing service requests, SLAs and multi-role access in the Hinokiya ecosystem.",
    longDescription:
      "The Housing Service Management Portal is used daily by support staff to manage repair requests, inspections and other housing services. I worked on building data-heavy screens that stay performant and readable under large workloads: list views with advanced filtering, search and pagination, plus detail views that mirror real-world processes. A key focus was designing RBAC-friendly UIs so each role only sees relevant queues, actions and sensitive information.",
    highlights: [
      "Implemented large data tables with filtering, search and pagination for thousands of records",
      "Designed role-aware views and actions aligned with the system's RBAC model",
      "Collaborated closely with backend team to refine REST API contracts and error handling",
      "Contributed UI patterns that were later reused across other internal tools",
    ],
    tech: ["React", "RBAC", "REST APIs", "Agile"],
    image: "/og-image.png",
    github: "",
    demo: "",
    span: "",
  },
  {
    slug: "genz-skills-platform",
    title: "Gen Z Skills Support Website",
    tag: "Product Internship • GEEK Up",
    context: "Real product for Gen Z learners",
    role: "Frontend intern in cross-functional squad",
    description:
      "Web platform that helps Gen Z explore skills, track progress and access curated content, with a separate admin experience.",
    longDescription:
      "During my internship at GEEK Up, I joined a product squad building a platform that supports Gen Z in exploring new skills. I implemented both admin and end-user flows using React, Refine and React Query: from list and detail views with complex filters to optimistic updates that keep the interface feeling fast. Working inside a mature product culture taught me how design systems, product discovery and engineering practices connect in real projects.",
    highlights: [
      "Delivered reusable UI blocks using React, Refine and React Query following the design system",
      "Implemented list/detail screens, filtering and optimistic updates for a smoother UX",
      "Worked closely with designers and PMs through Design Sprints and weekly releases",
      "Learned to trade off between ideal architecture and shipping value in short iterations",
    ],
    tech: ["React", "Refine", "React Query", "TypeScript"],
    image: "/og-image.png",
    github: "",
    demo: "",
    span: "span-2",
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

