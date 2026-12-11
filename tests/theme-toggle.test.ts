import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import Header from "../src/components/Header.astro";
import ThemeToggle from "../src/components/ThemeToggle.astro";

const ICON_PATTERN = /<svg|<img|<i[\s>]|<use|sun|moon|☀|☼|☾|☽|🌙|🌞|icon/i;

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("Theme toggle", () => {
  it("renders the plain letters L and D as buttons", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ThemeToggle);

    const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];
    expect(buttons).toHaveLength(2);
    expect(buttons.map((match) => match[2]?.trim())).toEqual(["L", "D"]);
    expect(buttons[0]?.[1]).toContain('data-theme-option="light"');
    expect(buttons[1]?.[1]).toContain('data-theme-option="dark"');
    expect(buttons[1]?.[1]).toContain('aria-pressed="true"');
    expect(visibleText(html)).toBe("L / D");
  });

  it("contains no sun or moon icons, SVGs, or images", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ThemeToggle);
    const markup = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
    expect(markup).not.toMatch(ICON_PATTERN);
  });

  it("is the only theme control in the header, which also has no icons", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Header, { props: { active: "projects" } });
    const markup = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
    expect(markup).not.toMatch(ICON_PATTERN);
    expect(visibleText(html)).toBe("Miles Waite / Modules Projects Research L / D");
  });
});
