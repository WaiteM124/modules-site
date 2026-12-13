import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { DOMParser } from "linkedom";
import { describe, expect, it } from "vitest";
import ResearchIndex from "../src/pages/research/index.astro";
import ResearchEntryPage from "../src/pages/research/[slug].astro";
import Header from "../src/components/Header.astro";
import Footer from "../src/components/Footer.astro";
import { getAllResearchEntries, getResearchEntry } from "../src/data/research";

type AnyComponent = Parameters<AstroContainer["renderToString"]>[0];
const ResearchEntry = ResearchEntryPage as unknown as AnyComponent;

function parse(html: string) {
  const document = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
  for (const node of document.querySelectorAll("script, style")) node.remove();
  return document;
}

async function render(component: Parameters<AstroContainer["renderToString"]>[0], props = {}, params = {}) {
  const container = await AstroContainer.create();
  return parse(await container.renderToString(component, { props, params }));
}

async function renderPage(
  component: AnyComponent,
  props = {},
  params: Record<string, string> = {},
  routePattern = "/",
) {
  const container = await AstroContainer.create();
  return parse(
    await container.renderToString(component, {
      props,
      params,
      request: new Request(`https://modules.mileswaite.net${routePattern}`),
    }),
  );
}

describe("Research data module", () => {
  it("exports at least one research entry", () => {
    const entries = getAllResearchEntries();
    expect(entries.length).toBeGreaterThan(0);
  });

  it("contains Research 001 with correct slug", () => {
    const entry = getResearchEntry("001-subpixel-sdf-kick");
    expect(entry).toBeDefined();
    expect(entry?.number).toBe("001");
    expect(entry?.code).toBe("R-001");
  });

  it("has valid media URLs on media.mileswaite.net", () => {
    const entry = getResearchEntry("001-subpixel-sdf-kick");
    expect(entry?.videoUrl).toBe("https://media.mileswaite.net/research/001-subpixel-sdf-kick.mp4");
    expect(entry?.posterUrl).toBe("https://media.mileswaite.net/research/001-subpixel-sdf-kick-poster.jpg");
  });

  it("has all required fields", () => {
    const entry = getResearchEntry("001-subpixel-sdf-kick");
    expect(entry).toBeDefined();
    if (entry) {
      expect(entry.slug).toBe("001-subpixel-sdf-kick");
      expect(entry.title).toBe("Sub-Pixel Line Anti-Aliasing on a Rotating Kick Vector");
      expect(entry.date).toBe("2026-12-12");
      expect(entry.overview).toBeTruthy();
      expect(entry.progression.length).toBe(4);
      expect(entry.measurements.length).toBe(4);
      expect(entry.system.pipeline).toBeTruthy();
      expect(entry.system.parameters).toBeTruthy();
      expect(entry.system.cookTime).toBeTruthy();
      expect(entry.system.hardware).toBeTruthy();
    }
  });
});

describe("Research index page", () => {
  it("renders the research heading", async () => {
    const document = await renderPage(ResearchIndex, {}, {}, "/research");
    expect(document.querySelector("h1")?.textContent).toContain("Research");
  });

  it("renders an index table with entries", async () => {
    const document = await renderPage(ResearchIndex, {}, {}, "/research");
    const table = document.querySelector("table");
    expect(table).not.toBeNull();

    const rows = document.querySelectorAll("tbody tr");
    expect(rows.length).toBeGreaterThan(0);
  });

  it("includes entry number, date, and title in table", async () => {
    const document = await renderPage(ResearchIndex, {}, {}, "/research");
    const firstRow = document.querySelector("tbody tr");
    expect(firstRow).not.toBeNull();

    const cells = firstRow?.querySelectorAll("td");
    expect(cells?.[0]?.textContent).toContain("001");
    expect(cells?.[1]?.textContent).toContain("2026-12-12");
  });

  it("links to individual research entry", async () => {
    const document = await renderPage(ResearchIndex, {}, {}, "/research");
    const link = document.querySelector('a[href="/research/001-subpixel-sdf-kick"]');
    expect(link).not.toBeNull();
  });

  it("has hairline borders on table rows", async () => {
    const document = await renderPage(ResearchIndex, {}, {}, "/research");
    const headerRow = document.querySelector("thead tr");
    expect(headerRow?.classList.contains("hairline-b")).toBe(true);

    const bodyRow = document.querySelector("tbody tr");
    expect(bodyRow?.classList.contains("hairline-b")).toBe(true);
  });
});

describe("Research entry page", () => {
  const entryRoute = "/research/001-subpixel-sdf-kick";

  it("renders the entry header with number and date", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    expect(document.body.textContent).toContain("001");
    expect(document.body.textContent).toContain("2026-12-12");
  });

  it("renders the full title", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const h1 = document.querySelector("h1");
    expect(h1?.textContent).toContain("Sub-Pixel Line Anti-Aliasing on a Rotating Kick Vector");
  });

  it("renders video element with correct src URL", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const video = document.querySelector("video#module-player");
    expect(video).not.toBeNull();
    expect(video?.getAttribute("src")).toBe("https://media.mileswaite.net/research/001-subpixel-sdf-kick.mp4");
  });

  it("renders video element with correct poster URL", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const video = document.querySelector("video#module-player");
    expect(video?.getAttribute("poster")).toBe(
      "https://media.mileswaite.net/research/001-subpixel-sdf-kick-poster.jpg",
    );
  });

  it("renders video caption with spec details", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    expect(document.body.textContent).toContain("1080×1080 · 60 FPS · 22.5s SEAMLESS 360° · SILENT · 129 KB H.264");
  });

  it("contains NO img tags in the entry body (strict: video only)", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const article = document.querySelector("[data-research-entry]");
    expect(article).not.toBeNull();

    const images = article?.querySelectorAll("img");
    expect(images?.length ?? 0).toBe(0);
  });

  it("renders the overview section", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    expect(document.body.textContent).toContain("Overview");
    expect(document.body.textContent).toContain("asymmetric kick-reactive vector");
  });

  it("renders all 4 progression steps", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    expect(document.body.textContent).toContain("Progression");
    expect(document.body.textContent).toContain("01");
    expect(document.body.textContent).toContain("02");
    expect(document.body.textContent).toContain("03");
    expect(document.body.textContent).toContain("04");
    expect(document.body.textContent).toContain("8× MSAA Polygon");
    expect(document.body.textContent).toContain("Linear GLSL SDF");
    expect(document.body.textContent).toContain("Gaussian SDF Falloff");
    expect(document.body.textContent).toContain("Supersample + Mipmap Downsample");
  });

  it("renders measurements table with hairline borders", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    expect(document.body.textContent).toContain("Measurements");

    const measurementRows = [...document.querySelectorAll("table tbody tr")].filter((row) =>
      row.textContent?.includes("px"),
    );
    expect(measurementRows.length).toBe(4);

    const hasBorders = measurementRows.every((row) => row.classList.contains("hairline-b"));
    expect(hasBorders).toBe(true);
  });

  it("renders system/parameters section", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    expect(document.body.textContent).toContain("System / Parameters");
    expect(document.body.textContent).toContain("Pipeline");
    expect(document.body.textContent).toContain("spring_sdf");
    expect(document.body.textContent).toContain("Parameters");
    expect(document.body.textContent).toContain("Lineweight 0.4");
    expect(document.body.textContent).toContain("Cook Time");
    expect(document.body.textContent).toContain("Hardware");
    expect(document.body.textContent).toContain("TouchDesigner");
  });

  it("renders back link to research index", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const backLinks = document.querySelectorAll('a[href="/research"]');
    expect(backLinks.length).toBeGreaterThan(0);
  });

  it("video element has muted and loop attributes", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const video = document.querySelector("video#module-player");
    expect(video?.hasAttribute("muted")).toBe(true);
    expect(video?.hasAttribute("loop")).toBe(true);
  });
});

describe("Navigation includes Research link", () => {
  it("header has research nav link (lowercase)", async () => {
    const document = await render(Header, { active: "projects" });
    const researchLink = document.querySelector('a[href="/research"]');
    expect(researchLink).not.toBeNull();
    expect(researchLink?.textContent).toContain("research");
  });

  it("header highlights Research when active", async () => {
    const document = await render(Header, { active: "research" });
    const researchLink = document.querySelector('a[href="/research"]');
    expect(researchLink?.classList.contains("text-ink")).toBe(true);
    expect(researchLink?.getAttribute("aria-current")).toBe("page");
  });

  it("footer maintains existing links without breaking", async () => {
    const document = await render(Footer);
    const apiLink = document.querySelector('a[href="/api"]');
    expect(apiLink).not.toBeNull();
    expect(apiLink?.textContent).toContain("/api");
  });
});

describe("Research entry uses font-mono for technical content", () => {
  const entryRoute = "/research/001-subpixel-sdf-kick";

  it("entry code uses monospace font", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const codeElements = document.querySelectorAll(".font-mono");
    expect(codeElements.length).toBeGreaterThan(0);
  });

  it("measurements table uses monospace font", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug: "001-subpixel-sdf-kick" }, entryRoute);
    const tables = document.querySelectorAll("table.font-mono");
    expect(tables.length).toBeGreaterThan(0);
  });
});

describe("Research 003 entry", () => {
  const slug = "003-particle-cloud";
  const route = "/research/003-particle-cloud";

  it("has the expected fields and media URLs", () => {
    const entry = getResearchEntry(slug);
    expect(entry).toBeDefined();
    expect(entry?.code).toBe("R-003");
    expect(entry?.number).toBe("003");
    expect(entry?.date).toBe("2026-12-13");
    expect(entry?.videoUrl).toBe("https://media.mileswaite.net/research/003-particle-cloud.mp4");
    expect(entry?.posterUrl).toBe("https://media.mileswaite.net/research/003-particle-cloud-poster.jpg");
    expect(entry?.aspectRatio).toBe("4:5");
    expect(entry?.progression.length).toBe(4);
    expect(entry?.measurements.length).toBe(4);
  });

  it("is listed in the research index", async () => {
    const document = await renderPage(ResearchIndex, {}, {}, "/research");
    expect(document.querySelector('a[href="/research/003-particle-cloud"]')).not.toBeNull();
  });

  it("renders the video, poster, 4:5 player and custom measurement headings", async () => {
    const document = await renderPage(ResearchEntry, {}, { slug }, route);
    const video = document.querySelector("video#module-player");
    expect(video?.getAttribute("src")).toBe("https://media.mileswaite.net/research/003-particle-cloud.mp4");
    expect(video?.getAttribute("poster")).toBe("https://media.mileswaite.net/research/003-particle-cloud-poster.jpg");
    expect(document.querySelector('[style*="aspect-ratio: 4 / 5"]')).not.toBeNull();
    expect(document.body.textContent).toContain("1080×1350 · 4:5 · 60 FPS · 60.0s");
    expect(document.querySelector("thead")?.textContent).toContain("15 s Average");
  });

  it("keeps Research 001 and 002 on the 1:1 player", async () => {
    for (const other of ["001-subpixel-sdf-kick", "002-tilted-sdf-ellipse"]) {
      const document = await renderPage(ResearchEntry, {}, { slug: other }, `/research/${other}`);
      expect(document.querySelector('[style*="aspect-ratio: 1 / 1"]')).not.toBeNull();
      expect(document.querySelector('[style*="aspect-ratio: 4 / 5"]')).toBeNull();
    }
  });
});
