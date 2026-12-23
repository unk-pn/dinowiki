# DinoWiki — Interactive Scientific Atlas

DinoWiki helps readers explore interconnected scientific data. Starting with a dinosaur's name, readers will be able to explore its classification, when it lived, and where fossils were found, then return to their original question with their context intact.

This document describes the agreed product direction. The [baseline specifications](../../openspec/specs/) describe implemented behavior. A separately approved OpenSpec change determines the scope of each implementation. Numerical targets are refined on working components.

## First milestone

The establish-design-system change covers the visual foundations, seven base components, styling for existing controls, a circular theme transition, and an internal review page. The product sections, scientific tools, and page transitions described below belong to future changes.

## Character and composition

Combine Linear's navigational precision, the expressive illustration and typography of natural history museums, and Apple's clear hierarchy and continuity of motion. Avoid game-like styling, generic dashboard layouts, and static presentations of the collection.

| Context | Composition priority |
| --- | --- |
| Home | Atmosphere, large typography, and spacious individual compositions |
| Catalog | A compact, open collection of illustrations in the Museum Grid |
| Dinosaur page | A large reconstruction, generous space, and a comfortable reading column |
| Geologic period | Storytelling and exploration of the timescale |
| Evolutionary tree, maps, and comparisons | As much room as possible for data and tools |

**Flat-first.** Group material with spacing, images, and typography. Give a container a distinct function. A neutral surface can set off navigation and tools. Keep permanent content free of decorative shadows and nested cards.

The four depth levels are Canvas, Contained, Floating, and Overlay. Temporary surfaces may use soft shadows. Dialogs, mobile navigation, and search use a black scrim at about 45% opacity without blur. Menus and tooltips are opaque, and the background around them remains visible.

The flexible grid uses a 4 px step with 2 px adjustments. Reading, Content, and Wide cap the width at 680, 960, and 1200 px, respectively. Full uses all available space. Illustration width is independent of text width. Use the actual space left after navigation. Reduce larger gaps on mobile. Keep headings close to the text that follows and group illustrations with captions and sources. Avoid stacking adjacent spacing or leaving empty areas for missing data.

## Color, typography, and graphics

- **Natural History** uses paper, limestone, and ivory tones in the light theme. **Neutral Precision** keeps dark surfaces nearly achromatic.
- **Amber** ties together primary actions, the current item, selection, links, focus, and brand graphics. Use distinct roles for action backgrounds, text on those backgrounds, accent text, and subtle fills. Keep neutral highlighting separate.
- **Success, Warning, Destructive, and Info** denote functional states. A local label and icon are usually sufficient. Warning should be distinguishable from Amber. Scientific uncertainty and missing translations or illustrations do not by themselves require a warning.
- **Onest** is used for the interface, body text, and visualizations. **Literata** distinguishes major scientific headings. The base sizes and line heights are 18/30 px for reading and 14/20 px for the interface. Aim for 65–75 characters per line in left-aligned prose. Check both English and Russian.
- Use weights 400, 500, and 600. Scale Display fluidly and limit scaling for headings and larger text. Use natural casing by default. Allow editorial uppercase selectively in Onest at 12–13 px with 0.08 em tracking. Apply slightly tighter tracking only to headings. Preserve text geometry across states.
- Use outline **Lucide** icons for system actions. Add scientific symbols as needed. Brand graphics may use geological strata, branching, anatomical drawings, and silhouettes. Keep decoration visibly distinct from data. Use DinoWiki as plain text until a separate logo exploration takes place.

### Scientific text

Show a reliable localized name first when available. Preserve the entity's rank and canonical name, omitting duplicate labels when the names match. Fall back to the scientific name when there is no translation. Show it in full on the detail page.

Use true Literata italics for explicitly marked genus and species names according to nomenclatural conventions. Keep higher taxa and authorship in roman type. Avoid inferring taxon names from Latin letters in arbitrary prose. Use true italics for emphasis as well.

Localize number formatting and unit symbols without automatic conversion. Use appropriate Unicode characters, tabular figures for comparisons, and proportional figures in prose. Preserve precision, ranges, and confidence. Distinguish zero, unknown values, inapplicable values, and technical failures. Preserve the recorded significant figures.

## Illustrations and scientific integrity

Prefer isolated reconstructions on transparent backgrounds with evidence-based anatomy, natural poses, materials, and lighting. A side view or slight turn makes the silhouette easier to read. Preserve the full silhouette, original proportions, and colors in both themes. Center the visible artwork optically, accounting for transparent margins. A neutral backing is acceptable if contrast is insufficient. Catalog scale serves the composition.

The MVP may use works by different artists if usage rights have been verified. A name is sufficient when artwork is unavailable. Use imagery of the correct taxon. State the nature of the reconstruction and any material qualifications next to the image. Author, source, license, and modifications must be accessible without hovering. Preserve originals and their relationship to derived versions.

Prefer Public Domain, CC0, CC BY, and CC BY-SA works and follow their conditions. Exclude CC BY-NC by default and evaluate CC BY-ND and other restrictions individually. Distinguish prototypes, technical image processing, decorative graphics, and scientific reconstructions. Publish generative scientific reconstructions only after adopting a dedicated policy and review process.

## Navigation and exploration

- On desktop, expand the sidebar when space allows. Let users choose between 256 and 64 px and retain the preference across visits. Temporary responsive collapse preserves that preference. On mobile, the menu opens over the page. The header offers the menu, DinoWiki, and search. Language and theme controls remain at the bottom of the navigation.
- Global Spotlight opens from the interface and via Cmd/Ctrl K. On mobile it fills the screen. Start with genera and scientific text. Before pagination, rank canonical and localized names by exact, prefix, and substring match in a stable order. Cancel obsolete requests. Local catalog search retains its own scope.
- Give standalone entities addressable pages. Use regular links that can open in a new tab. Link only confirmed entities. Panels are suitable inside tools. Distinguish the site path, the classification, and the user's exploration history.
- Reflect the query, filters, sorting, and pagination in the URL while avoiding a history entry for each keystroke. On return, restore the reading position, results state, or tool state. Treat a fresh visit to the catalog separately. Changing language preserves entity identity and the original query.
- Keep available data visible during background updates. Show errors locally and treat request cancellation as expected behavior. Cache state is independent of the scientific currency of the data.

## Motion and accessibility

Target WCAG 2.2 AA. Preserve native keyboard navigation, a skip link, visible focus, system zoom, and Forced Colors. Aim for touch targets of 44 × 44 CSS px. Provide alternatives to gestures, dragging, and hover. Focus, content readiness, and context restoration must work independently of animation completion.

Run functional feedback in parallel. Use overlapping phases for spatial transitions. Sequencing can support a guided scientific narrative. A new action interrupts the previous motion from its current position. Use CSS for simple feedback and prefer the View Transition API for changes between views. Justify GSAP separately.

| Scenario | Preliminary motion design |
| --- | --- |
| Catalog card | The whole area is interactive and focus is visible. Apply Brand Text and strengthen the underline in 120–180 ms. The reconstruction remains still |
| Theme change | Circular Reveal starts at the toggle and lasts 500 ms with Standard easing. Reassess the effect after the App Shell is in place |
| Sidebar | Coordinate the collapse over 280 ms and avoid repeated text reflow. On mobile, slide horizontally |
| Temporary surfaces | Dialog and Spotlight enter smoothly from 0.98 scale. Menus move 4 px without scaling |
| Standard navigation | Crossfade over 240 ms. Editorial pages use Fade & Rise with a 16 px offset over 320 ms. The shell remains still |

**Catalog → Dinosaur Detail.** In Cinematic Focus, the same reconstruction is the sole shared element. It travels directly and scales proportionally over 800 ms with Cinematic Balanced easing, with a mobile target of 650 ms. The catalog fades out over 160–200 ms. The heading, scientific name, and introduction enter with offsets of 16, 12, and 8–12 px and staggered starts 60–100 ms apart. The background stays fixed.

**Return navigation.** Direct Spatial Return takes 400 ms with Standard easing and about 350 ms on mobile. If the matching element is absent, its view changes, or its position cannot be restored, use Context Restore with a 240 ms Crossfade. Preserve the reconstruction's anatomy throughout the transition. Verify implementation separately against native browser history. Switch views instantly with reduced motion.

## Scientific visualizations — future changes

Use one source for graphics, labels, tables, and accessible alternatives. Show the pattern and legend first, then let users explore details and data provenance. Preserve established palettes with their source, version, and original values. Keep categories recognizable in both themes. Choose categorical, sequential, diverging, or domain-specific scales according to the task. Mark selection with an outline or marker and preserve the original data colors.

The user controls movement directly, through a directed transition, or through playback controls. Avoid autoplay, unsupported interpolation, decorative counters, and scroll hijacking.

- **Horizontal Cladogram.** Show relationships through horizontal branching. Give branch length a temporal interpretation only when the necessary data supports it.
- **Interactive Timeline.** Link a proportional geologic timescale to editorial pages for periods. Preserve uncertainty at boundaries.
- **Dual Geography.** Distinguish present-day fossil coordinates from reconstructed positions for a compatible time slice. Find locations alone cannot establish a geographic range. Pair a natural cartographic palette with compact controls.
- **Interactive 3D Globe.** After the MVP, add a globe alongside the two-dimensional map. Link rotation, zoom, markers, and switching between present-day and ancient Earth to the timeline and the selected taxon's page.

### Integrated Scientific Comparison

Compare physical dimensions at the species level. The primary view shows scientific silhouettes at the same scale, with an optional human reference. Full-color reconstructions may be offered as a secondary view when they preserve scale.

Prefer **Bar + Range** for numerical ranges. On a common scale for a single quantity, a solid bar extends from zero to the lower estimate. A visually distinct segment extends to the upper estimate. Label both bounds and repeat them with their units in a structured table. Use separate scales for length and mass. Preserve single estimates without adding an interval, and keep missing values distinct from zero. Assign a statistical confidence level to a range only if the source supports it.

Also compare classification, geological time, and fossil geography. Overlapping time ranges alone do not establish coexistence in the same habitat. Exclude game-style ratings and invented superiority scores.
