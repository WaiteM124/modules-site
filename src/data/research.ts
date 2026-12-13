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
  /** Optional player aspect ratio; defaults to 1:1. */
  aspectRatio?: string;
  /** Optional player format string (its fps drives the frame counter); defaults to the 1080x1080 string. */
  playerFormat?: string;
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
  {
    slug: "003-particle-cloud",
    code: "R-003",
    number: "003",
    date: "2026-12-13",
    title: "Particle Cloud: Piano-Swell-Driven 128k Curl-Noise Veil",
    videoUrl: "https://media.mileswaite.net/research/003-particle-cloud.mp4",
    posterUrl: "https://media.mileswaite.net/research/003-particle-cloud-poster.jpg",
    videoCaption: "1080×1350 · 4:5 · 60 FPS · 60.0s · 2.0s FADE IN / 2.5s FADE OUT · AUDIO · 87.0 MB H.264",
    aspectRatio: "4:5",
    playerFormat: "1080x1350 · 60 fps · 60s",
    overview:
      "128k GPU curl-noise particles driven by ambient piano swells in Ableton Live and TouchDesigner. A snaking vertical emitter unrolls into a translucent ice-blue veil; mid-band piano energy shapes turbulence, billowing, and crease luminance at 60 fps. Rendered offline at 1080×1350 from a 60 s excerpt (55–115 s) of piano_swells.wav, with the audio drive reading the same file frame for frame.",
    progression: [
      {
        number: "01",
        title: "GPU Simulation (sim, rgba32float, 512×256 = 128k)",
        content:
          "One pixel per particle in a feedback loop (fb_pos / fb_vel → sim → pos_out / vel_out). Particles respawn on a vertical line (Emitterheight 1.2) and a slow turning wind carries them off it, so the streaks unroll into a curtain. 3D curl noise at scale 0.05 folds the flow (about one fold per 7 s life; a higher scale breaks it into dust), with drift, soft walls and a 0.6/s speed cap.",
      },
      {
        number: "02",
        title: "Snaking Emitter and Seam-Free Birth",
        content:
          "The emitter line snakes slowly (simplex noise along y, ±0.11 in x and z). Each particle is born with a soft scatter (±0.05 x/z, ±0.06 y) already moving with the mean flow, and the vertex shader fades it in over its first 0.4 s of age, so no vertical spawn seam shows.",
      },
      {
        number: "03",
        title: "Screen-Space Gaussian Dots and Ice Tone Map",
        content:
          "Each particle is a screen-space quad shaped to a ~1 px Gaussian (exp(−2.2 r²)), drawn additively with no depth test. Particles carry light, not colour. A tone map applies t = 1 − exp(−light × exposure), Midlift 0.35 and Crease 0.35 (a halo where the blurred density is bright), then a four-stop ice ramp from near-black blue to ice white-blue at Ice tint 0.75. A 540×540 rgba16float blur supplies the local density.",
      },
      {
        number: "04",
        title: "Piano Swell Envelope and Offline Export",
        content:
          "piano_swells.wav is analysed once into per-band levels in dB (10th to 98th percentile). Swell = smoothstep(0.4, 0.95, 0.15 × level + 0.85 × mid), followed with Attack 0.15 s and Release 0.9 s. A swell raises turbulence, flow, emitter width, spread, drift, opacity and a little exposure; quiet passages are a slow, faint mist. The export steps the playhead frame by frame, so 3,600 frames at 60 fps match the audition exactly.",
      },
    ],
    measurementColumns: ["Count", "Render (GPU)", "15 s Average", "Per-Frame GPU", "Notes"],
    measurements: [
      {
        pass: "32k",
        resolution: "~2.6 ms",
        lateralDrift: "—",
        coreWidth: "sim ~0.2 ms",
        notes: "Tone map ~0.5 ms; calc ~0.4 ms CPU",
      },
      {
        pass: "65k",
        resolution: "~3–4 ms",
        lateralDrift: "55.8 fps",
        coreWidth: "6.8 ms avg / 8.2 p95",
        notes: "Live default",
      },
      {
        pass: "96k",
        resolution: "~5.3 ms",
        lateralDrift: "—",
        coreWidth: "—",
        notes: "—",
      },
      {
        pass: "128k",
        resolution: "5–9.6 ms",
        lateralDrift: "54.1 fps (lows 36–42)",
        coreWidth: "9.9 ms avg / 12.0 p95 / 14.3 max",
        notes: "Used for this export; offline, so not frame-limited",
      },
    ],
    system: {
      pipeline:
        "fb_pos / fb_vel → sim (1 px per particle, rgba32float) → pos_out → pts (instanced quads, pts_mat) → render (1080, rgba16float) + crease_blur (540², rgba16float) → tonemap → out1",
      parameters:
        "Count 128k · Turbulence 1 · Noisefreq 0.9 · Flowspeed 1 · Emitterwidth 0.04 · Emitterheight 1.2 · Life 7 s · Drift 0.08 · Pointopacity 0.05 · Ice tint 0.75 · Depthfade 0.6 · Exposure 1.2 · Midlift 0.35 · Crease 0.35 · Attack 0.15 s · Release 0.9 s",
      cookTime:
        "Live at 128k: render 5–9.6 ms GPU plus crease_blur ~1.0–1.3 ms and tonemap ~0.5 ms, 54.1 fps average over 15 s · exported offline at a locked 60 fps",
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
