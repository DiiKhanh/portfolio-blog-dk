# Systems Index

The portfolio opens with a short statement of what Khanh builds and two actions. Work examples follow immediately. Project details keep the narrative readable and make role, context, and tools easy to scan. Writing uses the same frame, with room for article contents and code.

## Color

| Role | Light | Dark |
| --- | --- | --- |
| Page | `#F4F7FF` | `#121B2B` |
| Surface | `#E6EDFC` | `#1E2C45` |
| Text | `#142343` | `#EFF4FF` |
| Muted text | `#485D81` | `#B0C0DC` |
| Accent and focus | `#2248A1` | `#D1EC73` |
| On accent | `#F7FAFF` | `#19230D` |
| Decorative rule | `#B8C5DF` | `#4B5C7B` |
| Illustration ground | `#DFEBFF` | `#233552` |
| Illustration ink | `#2248A1` | `#D1EC73` |

Use rules to separate sections and list rows. Reserve tinted surfaces for code, inputs, and selection. Underline inline prose links and the current masthead link. Use accent color, text weight, borders, and active markers to identify other actions. Hover feedback appears through an underline, a color change, or a tinted surface. Keyboard focus uses an accent outline. Syntax highlighting has a palette for each theme.

## Type and layout

- Set display and body copy in the system sans stack. Display headings use weight 740, `-0.028em` tracking, `0.025em` word spacing, and `1.04` leading.
- Scale the home display from `2.45rem` to `4.6rem` on wide screens and from `1.9rem` to `2.85rem` on phones. Long titles wrap.
- Limit reading columns to `65ch` at `1.0625rem` with `1.7` leading. Set labels and technology lists in system mono at `0.79rem`, and code at `0.875rem`.
- Cap the frame at `62rem`. Use `2.5rem` gutters on wide screens and `1rem` gutters at `42rem` and below. The masthead links are Work, Writing, Services, Lab and Contact; at `32rem` and below the theme button joins the name and the links take their own row. Interactive controls in the masthead, action rows, forms and disclosures have at least `44px` of height.

## Route patterns

- **Home.** Keep the intro open. Follow it with selected work, then About, Skills, Experience, and Contact. Project cards show their context tag and up to three technologies, and open their case study from anywhere on the card. The CV is available under About. Contact is the destination for the second hero action.
- **Work.** Start with the project title and summary, followed by role and context facts. Keep the project illustration compact, then place the overview and contributions alongside a compact technologies rail on wide screens. Stack the rail after the narrative on phones. Close with a link to Services and retain the Back to work link. Omit metadata groups and contributions when their data is absent. A project with another version of the same work links to it with one sentence under the role and context facts. An evidence-led case study replaces the illustration with ruled sections: overview, problem and constraints beside the technologies rail, then decisions with their rationale and trade-off, a full-width architecture figure, a product UI gallery, contribution with what was validated and its limits, and verified artifact links. Phone screens form three columns on wide screens and a single narrow column on phones. A narrative section can carry full-width figures. Figures with a dark variant follow the site theme. Full-width figures scroll inside their frame on phones, and drawn diagrams keep their authored size, with a scroll hint, at `52rem` and below.
- **Services.** Open with who the work is for and an email action. Follow with offer cards that link related case studies, a numbered process, and a closing email action. Offers carry no prices, testimonials, or availability promises.
- **Lab.** One scene at a time, framed by the same masthead, type and rules. Each scene has its own address, and a row of links under the masthead lists them with the current one underlined. The parking page opens on a flat plan that follows each event, and 3D downloads only after Load 3D. The theme picks the look: a miniature diorama in soft daylight on the light theme, wet asphalt at night on the dark theme. Changing theme keeps the event, the cars and the camera angle. The picture is the one place with its own colours, lighting and camera movement; controls, text and the plan use the site tokens. A free bay stays readable from every angle: a labelled ring in the scene and the same names in text below it. Reduced motion moves cars and camera straight to their end state. Data is invented and labelled as simulated. A further scene that needs no depth stays a flat step-by-step diagram. **Blind spots** (`/lab/blind-spots`) starts as a solid car park with one labelled camera, then keeps only what that camera measures: points of light on the dark theme, cobalt and red ink on paper on the light theme. Hidden ground is hatched and a hidden bay shows a question mark. Under reduced motion nothing moves until Play motion is pressed. **Gate check-in** (`/lab/gate`) opens on a themed still. After Load 3D the camera follows the car from the gate to a bay. A sideways drag or the turn controls adjust the view. On phones the full check-in screen sits below the car. Reduced motion waits for Play motion. Each entry requires confirmation, and an offline ticket stays pending until reconnection.
- **Writing.** Feature the latest post on the unfiltered listing. Group the remaining posts by year. The tag filter uses buttons on desktop and a native select on phones. A post row opens its post from anywhere on the row. Place the article outline or course navigation in a left rail on wide screens and in a disclosure between the header and prose on phones. Keep code scrolling within the code block. Course lessons with no published article appear as text.

## Feedback and motion

Every button scales to `0.97` on pointer press in `160ms` and releases in `100ms`, using `cubic-bezier(0.23, 1, 0.32, 1)`. The filled action adds an active inset and the others a tint, both immediately. Keyboard focus keeps the outline and skips scaling.

A secondary action moves only its arrow `3px` over `135ms` with the same easing. Cards and post rows that are links change their border or tint over `140ms`. These effects require a fine pointer and hover capability; a press shows the tint on every device.

Route changes, filters, theme switching, disclosures, and reading controls respond immediately. When the answer comes from the server, the pressed tag or menu link is marked at once, and a list still waiting for its posts dims after `120ms`.

Something that appears takes `200ms` and leaves in `120ms`: the Back to top button rises `0.5rem` as it fades. A copy button swaps its label for a check mark and "Copied" in `160ms`. A Lab plan clears in `120ms` before its scene fades in over `320ms`, and the gate still dissolves into its scene in `400ms`. A control that is not available yet stays in place, muted, so its neighbours do not move.

Reduced motion removes transforms and transitions from this feedback. Focus outlines, active insets and tints, links, and selected states remain visible, and a list still waiting for its posts dims at once.

The shared tokens and interactions live in [globals.css](src/app/globals.css). Route styles live in [home.css](src/app/home.css), [project.css](src/app/projects/project.css), [services.css](src/app/services/services.css), [blog.css](src/app/blog/blog.css), and [lab.css](src/app/lab/lab.css).
