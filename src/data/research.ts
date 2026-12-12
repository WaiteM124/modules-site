/**
 * Static research entries.
 * Each entry has rich structured content that extends beyond the typical D1 entry.
 */

export interface ProgressionStep {
  number: string;
  title: string;
  content: string;
}

export interface MeasurementRow {
  pass: string;
  resolution: string;
  lateralDrift: string;
  coreWidth: string;
  notes: string;
}

export interface ResearchEntry {
  slug: string;
  code: string;
  number: string;
  date: string;
  title: string;
  videoUrl: string;
  posterUrl: string;
  videoCaption: string;
  overview: string;
  progression: ProgressionStep[];
  measurements: MeasurementRow[];
  system: {
    pipeline: string;
    parameters: string;
    cookTime: string;
    hardware: string;
  };
  /** Optional measurements-table headings; defaults to the Research 001 headings. */
  measurementColumns?: [string, string, string, string, string];
}

export const researchEntries: ResearchEntry[] = [
  {
    slug: "001-subpixel-sdf-kick",
    code: "R-001",
    number: "001",
    date: "2026-12-12",
    title: "Sub-Pixel Line Anti-Aliasing on a Rotating Kick Vector",
    videoUrl: "https://media.mileswaite.net/research/001-subpixel-sdf-kick.mp4",
    posterUrl: "https://media.mileswaite.net/research/001-subpixel-sdf-kick-poster.jpg",
    videoCaption: "1080×1080 · 60 FPS · 22.5s SEAMLESS 360° · SILENT · 129 KB H.264",
    overview:
      "An asymmetric kick-reactive vector in TouchDesigner (100% right travel, 10% left counterweight tail, Springdamping 0.9 for zero tail ringing, rotating continuously at 16°/s). Drawn via a 16-bit analytical Gaussian SDF at 1280×1280 (the TouchDesigner Non-Commercial resolution cap) and mipmap-downsampled to 1080×1080 via sdf_down, holding 60 fps at ~0.2 ms total GPU cook time on Intel UHD 630.",
    progression: [
      {
        number: "01",
        title: "8× MSAA Polygon (render, 1080×1080, rgba8fixed)",
        content:
          "A ~2.6 px rotated bar (Lineweight 0.4, end caps disabled) showed visible diagonal stair-stepping and shimmer off-axis — 8 discrete sub-pixel coverage steps in 8-bit. Measured centre-line lateral drift: 0.043 px std.",
      },
      {
        number: "02",
        title: "Linear GLSL SDF (spring_sdf, 1080×1080, rgba16float)",
        content:
          "Replaced the polygon bar with an analytical segment distance shader (smoothstep over 0.65 px). Measurably straighter (0.025 px), yet nearly identical visually at 1× because linear 0.5 coverage displays at ~73% brightness in sRGB against black.",
      },
      {
        number: "03",
        title: "Gaussian SDF Falloff (1080×1080, rgba16float)",
        content:
          "Switched the edge roll-off to exp(-(dist / (0.62 * px))²) outside a tight core (max(0, uHalfWidth - 0.20 * px)). Softer sRGB transition without bloating the stroke; lateral drift dropped to 0.018 px (~3.25 px core).",
      },
      {
        number: "04",
        title: "1280×1280 Supersample + Mipmap Downsample (sdf_down → 1080×1080, rgba16float)",
        content:
          "2× supersampling (2160×2160) hits the TouchDesigner Non-Commercial 1280×1280 ceiling. Rendering the SDF at 1280×1280 and mipmap-downsampling to 1080×1080 halved residual drift again to 0.011 px (4× reduction vs 8× MSAA polygon) while holding 60 fps.",
      },
    ],
    measurements: [
      {
        pass: "8× MSAA Polygon",
        resolution: "1080×1080 (rgba8)",
        lateralDrift: "0.043 px",
        coreWidth: "~2.6 px",
        notes: "Visible diagonal stair-stepping",
      },
      {
        pass: "Linear GLSL SDF",
        resolution: "1080×1080 (rgba16f)",
        lateralDrift: "0.025 px",
        coreWidth: "~2.75 px",
        notes: "Linear edge still harsh in sRGB",
      },
      {
        pass: "Gaussian GLSL SDF",
        resolution: "1080×1080 (rgba16f)",
        lateralDrift: "0.018 px",
        coreWidth: "~3.25 px",
        notes: "Smooth sRGB roll-off",
      },
      {
        pass: "Gaussian SDF + Supersample",
        resolution: "1280² → 1080² (rgba16f)",
        lateralDrift: "0.011 px",
        coreWidth: "~3.25 px",
        notes: "Final · 4× straighter · ~0.2 ms",
      },
    ],
    system: {
      pipeline: "spring_sdf (1280², rgba16float) → sdf_down (1080², mipmap) → sdf_comp → 16-bit glow → out1",
      parameters: "Lineweight 0.4 · Springtail 0.1 · Springdamping 0.9 · Springrotspeed 16°/s",
      cookTime:
        "0.12–0.20 ms (spring_sdf) + 0.03 ms (sdf_down) + 0.03–0.04 ms (sdf_comp) vs 0.44 ms 3D render · 60 fps",
      hardware: "TouchDesigner 2025.33550 (Non-Commercial) · Intel UHD 630",
    },
  },
  {
    slug: "002-tilted-sdf-ellipse",
    code: "R-002",
    number: "002",
    date: "2026-12-12",
    title: "3D-Tilted Analytical SDF Ellipse with Write-On / Wipe-Off Echo",
    videoUrl: "https://media.mileswaite.net/research/002-tilted-sdf-ellipse.mp4",
    posterUrl: "https://media.mileswaite.net/research/002-tilted-sdf-ellipse-poster.jpg",
    videoCaption: "1080×1080 · 60 FPS · 20.0s SEAMLESS 360° · SILENT · 518 KB H.264",
    overview:
      "A C#1 (MIDI note 37) triggered 3D-tilted ellipse in TouchDesigner (70° tilt, 18°/s rotation, 0.4 s decay), echoed 0.10 s later by a single concentric inner 180° arc (0.80× scale) that writes on from one end (head = arc × smoothstep 0–0.55) and wipes off from the other (tail = arc × smoothstep 0.30–1.0) over 0.40 s, with rounded Gaussian end-caps and a start angle that advances on each hit. Drawn as a 16-bit (rgba16float) analytical Gaussian SDF at 1280×1280 and mipmap-downsampled to 1080×1080, using an exact ellipse distance written cancellation-free so it stays stable in fp32 when the minor axis is sub-pixel (edge-on). 0 ms GPU at rest (cook-gated ell_sw), ~1.9 ms average while lit at 60 fps on Intel UHD 630.",
    progression: [
      {
        number: "01",
        title: "3D-Tilted Outer Ellipse (ell_sdf, C#1 / note 37)",
        content:
          "Each hit flashes a unit circle tumbling in 3D, seen orthographically: the hinge turns at Ellipserotspeed 18°/s and the tilt swings ±Ellipsetilt 70° through face-on at 0.61× that rate. The flash decays with tau = Ellipsedecay 0.4 s, and the far side dims by up to 45% × |sin tilt| as a depth cue.",
      },
      {
        number: "02",
        title: "Four Nested Rings → Single Echo Arc",
        content:
          "The first pass drew four concentric full inner rings after each hit. The second pass replaced them with one echo arc on an inner ellipse at Ellipsetracescale 0.80× the radius, sharing the same centre and live 3D orientation, starting Ellipsetracedelay 0.10 s after the hit.",
      },
      {
        number: "03",
        title: "Write-On / Wipe-Off (smoothstep 0–0.55 / 0.30–1.0)",
        content:
          "Over Ellipsetracedur 0.40 s the head advances as arc × smoothstep(0, 0.55, p) while the tail chases it as arc × smoothstep(0.30, 1.0, p), so the two meet at the far end and the arc is gone. With these ramps the visible arc peaks at ~140° near p 0.47. Brightness fades in and out on the drawn length, so the arc never starts or ends as a dot.",
      },
      {
        number: "04",
        title: "Rounded Caps, Advancing Start Angle, fp32-Safe Distance",
        content:
          "Arc ends are round Gaussian caps measured as screen-space distance to the end points. Each hit's start angle is the previous start plus the arc plus the golden angle, so repeated hits travel around the ring. The ellipse distance uses a 4-step evolute iteration written cancellation-free, then the same Gaussian edge as the kick line.",
      },
    ],
    measurementColumns: ["Stage", "Timing", "Inner Arc", "Extent", "Notes"],
    measurements: [
      {
        pass: "Main ellipse",
        resolution: "t = 0",
        lateralDrift: "—",
        coreWidth: "Outer ellipse",
        notes: "70° tilt · 18°/s · 0.4 s decay",
      },
      {
        pass: "Echo delay",
        resolution: "+0.10 s",
        lateralDrift: "Not yet drawn",
        coreWidth: "0.80× scale",
        notes: "Same centre and 3D orientation",
      },
      {
        pass: "Draw-on",
        resolution: "~29% of 0.40 s",
        lateralDrift: "Head advancing",
        coreWidth: "98° drawn",
        notes: "Captured echo frame",
      },
      {
        pass: "Mid-sweep",
        resolution: "~54% of 0.40 s",
        lateralDrift: "Near widest",
        coreWidth: "130°",
        notes: "Visible arc peaks at ~140° near p 0.47",
      },
      {
        pass: "Erasing",
        resolution: "~83% of 0.40 s",
        lateralDrift: "Tail chasing head",
        coreWidth: "26° tail",
        notes: "Vanishes as head and tail meet",
      },
    ],
    system: {
      pipeline:
        "ell_sdf (1280², rgba16float) → ell_down (1080², mipmap) → ell_sw (0 = ell_blank at rest) → sdf_comp → out1",
      parameters:
        "Ellipsetilt 70° · Ellipserotspeed 18°/s · Ellipsedecay 0.4 s · Ellipsetracescale 0.8 · Ellipsetracearc 180° · Ellipsetracedelay 0.1 s · Ellipsetracedur 0.4 s",
      cookTime:
        "0 ms at rest (ell_sw not cooked) · ell_sdf ~1.9 ms GPU avg (3.5 ms max) + ell_down ~0.8 ms GPU while lit · 60 fps",
      hardware: "TouchDesigner 2025.33550 (Non-Commercial) · Intel UHD 630",
    },
  },
];

export function getResearchEntry(slug: string): ResearchEntry | undefined {
  return researchEntries.find((entry) => entry.slug === slug);
}

export function getAllResearchEntries(): ResearchEntry[] {
  return researchEntries;
}
