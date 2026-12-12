import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { DOMParser } from "linkedom";
import { describe, expect, it } from "vitest";
import Header from "../src/components/Header.astro";
import ThemeToggle from "../src/components/ThemeToggle.astro";

const ICON_ELEMENTS = "svg, img, i, use, picture, canvas, [class*='icon'], [class*='sun'], [class*='moon']";
const ICON_TEXT = /sun|moon|☀|☼|☾|☽|🌙|🌞|🌓|🌗/i;

/** Parse rendered markup into a DOM, dropping <script> and <style> so only rendered content remains. */
function parse(html: string) {
  const document = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
  for (const node of document.querySelectorAll("script, style")) node.remove();
  return document;
}

function visibleText(element: { textContent: string | null }): string {
  return (element.textContent ?? "").replace(/\s+/g, " ").trim();
}

async function render(component: Parameters<AstroContainer["renderToString"]>[0], props = {}) {
  const container = await AstroContainer.create();
  return parse(await container.renderToString(component, { props }));
}

describe("Theme toggle", () => {
  it("renders the plain letters l and d as buttons (lowercase)", async () => {
    const document = await render(ThemeToggle);
    const buttons = [...document.querySelectorAll("button")];

    expect(buttons.map((button) => visibleText(button))).toEqual(["l", "d"]);
    expect(buttons[0]?.getAttribute("data-theme-option")).toBe("light");
    expect(buttons[1]?.getAttribute("data-theme-option")).toBe("dark");
    expect(buttons[1]?.getAttribute("aria-pressed")).toBe("true");
    expect(visibleText(document.body)).toBe("l / d");
  });

  it("contains no sun or moon icons, SVGs, or images", async () => {
    const document = await render(ThemeToggle);
    expect(document.querySelectorAll(ICON_ELEMENTS)).toHaveLength(0);
    expect(document.body.innerHTML).not.toMatch(ICON_TEXT);
  });

  it("is the only theme control in the header, which also has no icons", async () => {
    const document = await render(Header, { active: "projects" });
    expect(document.querySelectorAll(ICON_ELEMENTS)).toHaveLength(0);
    expect(document.body.innerHTML).not.toMatch(ICON_TEXT);
    expect(document.querySelectorAll("[data-theme-option]")).toHaveLength(2);
    expect(visibleText(document.body)).toBe("miles waite / modules projects research l / d");
  });
});

describe("Dark mode default", () => {
  it("dark button is pressed by default", async () => {
    const document = await render(ThemeToggle);
    const darkButton = document.querySelector('[data-theme-option="dark"]');
    const lightButton = document.querySelector('[data-theme-option="light"]');
    expect(darkButton?.getAttribute("aria-pressed")).toBe("true");
    expect(lightButton?.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("Header lowercase styling", () => {
  it("header brand, nav links, and theme toggle use lowercase text without forced uppercase", async () => {
    const document = await render(Header, { active: "projects" });

    const brandLink = document.querySelector("header a[href='/']");
    expect(brandLink).toBeTruthy();
    expect(visibleText(brandLink!)).toBe("miles waite / modules");
    expect(brandLink?.classList.contains("normal-case")).toBe(true);

    const navLinks = [...document.querySelectorAll("nav a")];
    expect(navLinks.map((link) => visibleText(link))).toEqual(["projects", "research"]);
    navLinks.forEach((link) => {
      expect(link.classList.contains("normal-case")).toBe(true);
    });

    const themeToggle = document.querySelector(".theme-toggle");
    expect(themeToggle).toBeTruthy();
    expect(visibleText(themeToggle!)).toBe("l / d");
    expect(themeToggle?.classList.contains("normal-case")).toBe(true);
  });
});
