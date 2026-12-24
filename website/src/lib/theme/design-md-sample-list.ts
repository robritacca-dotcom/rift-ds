/** The example looks (design-md-samples.ts), as data the server and the page both read. */

export interface DesignMdSample {
  id: string;
  label: string;
  /** Its action colour, for a swatch before the file is read. */
  swatch: string;
  /** What reading its file gives (theme-values.ts), for an assistant asked about it. Both are held to the file by import-design-md.test.ts, which prints the line to put here when a file changes. */
  values: string;
}

export const DESIGN_MD_SAMPLES: readonly DesignMdSample[] = [
  {
    id: "apple",
    label: "Apple",
    swatch: "#0066CC",
    values:
      "action colour as painted #0066CC (#2997FF in dark mode); headings Inter 600, body Inter 400; corners 0%, pill buttons; spacing 100%; type size 105%; letter spacing -2.5%; shadows flat; accents #FF668A #9090D5 #6666FF #FF9C66 #FFD166 #66FFD7. matched to the file: Action colour #0066CC, Neutral scale 6 greys, Pill buttons, Display weight 600, Heading weight 600, Body weight 400, Elevation, Text colour; closest fit: Radius 0%, Density 100%, Type scale 105%, Tracking -2.5%, Body face, Accents, AI gradient, Background field, Shader; rift's own: Status colours, Logo colour, Logo end colour, Display colour, Heading colour, Motion 100%",
  },
  {
    id: "spotify",
    label: "Spotify",
    swatch: "#17A74A",
    values:
      "action colour as painted #17A74A (#1ED760 in dark mode); headings DM Sans 700, body Nunito Sans 400; corners 30%, pill buttons; spacing 100%; type size 100%; shadows default; accents #F3727F #A753F5 #539DF5 #FFA42B #F5C453 #53F5DD. matched to the file: Neutral scale 3 greys, Status colours 3 of 4, Pill buttons, Heading weight 700, Type scale 100%, Body weight 400, Text colour; closest fit: Action colour #1ED760, Radius 30%, Density 100%, Body face, Heading face, Elevation, Accents, AI gradient, Background field, Shader; rift's own: Display weight, Logo colour, Logo end colour, Display colour, Heading colour, Motion 100%",
  },
  {
    id: "meta",
    label: "Meta",
    swatch: "#000000",
    values:
      "action colour as painted #161616 (#CED0D4 in dark mode); headings Montserrat 500, body Montserrat 400; corners 70%, pill buttons; spacing 100%; type size 100%; letter spacing -1%; shadows default; accents #F0284A #A121CE #0091FF #FFE200 #FFB200 #31A24C. matched to the file: Neutral scale 4 greys, Status colours 3 of 4, Pill buttons, Display weight 500, Heading weight 500, Type scale 100%, Body weight 400, Tracking -1%, Text colour; closest fit: Action colour #000000, Radius 70%, Density 100%, Body face, Elevation, Logo colour, Accents, AI gradient, Background field, Shader; rift's own: Logo end colour, Display colour, Heading colour, Motion 100%",
  },
];

export const isDesignMdSample = (id: string) => DESIGN_MD_SAMPLES.some((sample) => sample.id === id);
