/**
 * The MCP endpoint's check_code tool: each case is one rule from /AGENTS.md
 * caught, or one false alarm it must not raise.
 */
import { describe, expect, it } from "vitest";

import { checkCode, detectLanguage } from "./check-code";

const rules = (code: string, language?: "css" | "tsx") =>
  checkCode(code, language).findings.map((f) => f.rule);

describe("checkCode on CSS", () => {
  it("passes a stylesheet written in tokens", () => {
    const result = checkCode(
      `.page {\n  padding: var(--padding-400);\n  color: var(--color-text-primary);\n  border-radius: var(--radius-300);\n  margin: 0 auto;\n  border: 1px solid var(--color-divider);\n}`
    );
    expect(result.language).toBe("css");
    expect(result.findings).toEqual([]);
  });

  it("names a misspelt token and the one it meant", () => {
    const [finding] = checkCode(`.a { color: var(--color-text-primry); }`).findings;
    expect(finding).toMatchObject({ rule: "token-name", severity: "error", line: 1 });
    expect(finding.fix).toContain("--color-text-primary");
  });

  it("accepts a custom property the code declares itself", () => {
    expect(rules(`:root { --sidebar-width: 18rem; }\n.a { width: var(--sidebar-width); }`)).toEqual([]);
  });

  it("flags a raw colour and offers the tokens that hold it", () => {
    const [finding] = checkCode(`.a {\n  background: #0e6e8f;\n}`).findings;
    expect(finding).toMatchObject({ rule: "raw-value", line: 2 });
    expect(finding.fix).toMatch(/--color-/);
  });

  it("flags raw spacing, durations and type values, but not arithmetic or fallbacks", () => {
    expect(rules(`.a { padding: 12px; }`)).toEqual(["raw-value"]);
    expect(rules(`.a { transition: opacity 200ms ease; }`)).toEqual(["raw-value"]);
    expect(rules(`.a { font-size: 14px; }`)).toEqual(["raw-value"]);
    expect(rules(`.a { padding: calc(var(--padding-200) + 2px); gap: var(--gap-200, 8px); }`)).toEqual([]);
  });

  it("sends an icon's size to --icon-size", () => {
    expect(rules(`.nav-icon { font-size: 20px; }`)).toEqual(["icon-size"]);
  });

  it("flags a selector on a library class", () => {
    expect(rules(`.toolbar .ds-button { padding: var(--padding-200); }`)).toEqual(["restyle"]);
  });

  it("skips a finding a ds-allow comment sanctions, and counts it", () => {
    const result = checkCode(`.a {\n  /* ds-allow(color): the partner's brand mark */\n  background: #ff0000;\n}`);
    expect(result.findings).toEqual([]);
    expect(result.allowed).toBe(1);
  });
});

describe("checkCode on TSX", () => {
  const header = `import { Button, Dialog } from "rift-ds";\n`;

  it("detects TSX", () => {
    expect(detectLanguage(`${header}export function A() { return <Button label="Go" />; }`)).toBe("tsx");
  });

  it("passes library components used as documented", () => {
    expect(rules(`${header}export const A = () => <Button label="Save" variant="primary" size="compact" onClick={() => {}} />;`)).toEqual([]);
  });

  it("flags a variant the union does not have, with the ones it does", () => {
    const [finding] = checkCode(`${header}const a = <Button label="Delete" variant="danger" />;`).findings;
    expect(finding).toMatchObject({ rule: "prop-value", line: 2 });
    expect(finding.fix).toContain("`primary`");
  });

  it("reads a literal in braces as a literal", () => {
    expect(rules(`${header}const a = <Button label="Go" variant={"huge"} />;`)).toEqual(["prop-value"]);
  });

  it("suggests the prop a typo meant", () => {
    const [finding] = checkCode(`${header}const a = <Button label="Go" varient="primary" />;`).findings;
    expect(finding).toMatchObject({ rule: "prop-name" });
    expect(finding.fix).toContain("variant");
  });

  it("flags a deprecated prop with its replacement", () => {
    const [finding] = checkCode(`${header}const a = <Button label="Go" priority="primary" />;`).findings;
    expect(finding.rule).toBe("deprecated");
    expect(finding.fix).toBeTruthy();
  });

  it("flags style on a library component, but not on the app's own elements", () => {
    expect(rules(`${header}const a = <Button label="Go" style={{ margin: 4 }} />;`)).toEqual(["restyle"]);
    expect(rules(`${header}const a = <div style={{ display: "grid" }} />;`)).toEqual([]);
  });

  it("follows an aliased import", () => {
    expect(rules(`import { Button as Action } from "rift-ds/components/Button/Button";\nconst a = <Action label="Go" variant="loud" />;`)).toEqual(["prop-value"]);
  });

  it("points a hand-written control at its component, but leaves a hidden input", () => {
    const [finding] = checkCode(`const a = <button onClick={go}>Save</button>;`, "tsx").findings;
    expect(finding).toMatchObject({ rule: "native-element", severity: "warning" });
    expect(finding.fix).toContain("Button");
    expect(rules(`const a = <input type="hidden" name="id" value={id} />;`, "tsx")).toEqual([]);
  });

  it("sends a document key listener to useShortcut", () => {
    expect(rules(`useEffect(() => { document.addEventListener("keydown", onKey); }, []);`, "tsx")).toEqual(["key-listener"]);
  });

  it("checks token names in strings", () => {
    expect(rules(`const s = { color: "var(--color-txt-primary)" };`, "tsx")).toEqual(["token-name"]);
  });

  it("does not read a comparison or a generic as a tag", () => {
    expect(rules(`const ok = a<b && useState<string>("x");`, "tsx")).toEqual([]);
  });

  it("ignores code in comments", () => {
    expect(rules(`// <button>old</button>\n/* <table /> */\nconst a = 1;`, "tsx")).toEqual([]);
  });
});
