/**
 * Labs: the sketchbook. How far the theming stretches toward a look nothing
 * in the system was drawn for: a dashboard in marker on notebook paper.
 *
 * The look is the real Sketchbook theme (THEME_PRESETS.sketchbook and its
 * treatment, website/src/styles/theme-treatments/sketchbook.css), switched
 * on while the lab is mounted, so it follows the colour mode like any
 * theme. Every control is a library component. What stays in the lab is
 * what no theme can ship: the tilt of a sticky note, the tape, the doodles
 * in the margin and the wobbly pencil retrace. /labs/sketchbook/merchant-sales
 * wears the same theme over a working template.
 *
 * This route is noindex, chromeless, and excluded from the chat corpus
 * (see EXCLUDED_ROUTES in generate-site-corpus.mjs).
 */

import Sketchbook from "./Sketchbook";

export default function LabsSketchbookPage() {
  return <Sketchbook />;
}
