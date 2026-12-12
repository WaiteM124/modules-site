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
];

export function getResearchEntry(slug: string): ResearchEntry | undefined {
  return researchEntries.find((entry) => entry.slug === slug);
}

export function getAllResearchEntries(): ResearchEntry[] {
  return researchEntries;
}
