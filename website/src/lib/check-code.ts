/**
 * checkCode — the MCP endpoint's `check_code` tool: holds a consumer's CSS or
 * TSX to the rules /AGENTS.md gives an agent building with the library, so an
 * agent can check what it just wrote before a person sees it.
 *
 * It is a lint, not a compiler: a deterministic scan over the text it is
 * handed, with no model, no network and nothing stored. It reads only the
 * published data the rest of /api/mcp reads (the token registry, the resolved
 * token values, the component prop API), so the corpus rule holds: the worst
 * case of any request is a stranger checking their own code against public
 * data. Every pattern here is linear in the input; the route caps its length.
 *
 * Each rule is one line of AGENTS.md's Rules or "Check your work" section:
 *
 *   token-name      a var(--…) that is no token and is not declared in the code
 *   raw-value       a literal colour, duration or easing, type value, or
 *                   spacing or radius length (the library's own floor, from
 *                   scripts/validate-raw-values.mjs), with the tokens that
 *                   hold the same value in the base theme
 *   icon-size       font-size on an icon, where --icon-size belongs
 *   restyle         a selector on a ds- class, or a style or ds- className
 *                   passed to a library component
 *   native-element  a hand-written button, input, select, textarea, table or
 *                   dialog, with the component to use
 *   prop-value      a string the prop's union does not include
 *   prop-name       an attribute one edit from a real prop (`varient`)
 *   deprecated      a deprecated component or prop, with its replacement
 *   key-listener    a document or window key listener, where useShortcut goes
 *
 * A finding is sanctioned by a comment holding `ds-allow` on its line or the
 * line above, the convention the library uses on itself; the answer counts
 * what it skipped that way. What it cannot judge from text (whether the
 * action colour is decoration, whether a layout holds at every width, whether
 * props type-check) is listed in `notChecked`, so nobody reads a clean answer
 * as more than it is.
 */
import { tokenRegistry } from "rift-ds/tokens/registry";
import { BASE_THEME_ID, tokenValues } from "rift-ds/tokens/values";

import {
  componentApi,
  type ComponentApiEntry,
  type ComponentExportApi,
} from "@/data/component-api.generated";

export type CheckRule =
  | "token-name"
  | "raw-value"
  | "icon-size"
  | "restyle"
  | "native-element"
  | "prop-value"
  | "prop-name"
  | "deprecated"
  | "key-listener";

export interface CheckFinding {
  line: number;
  rule: CheckRule;
  severity: "error" | "warning";
  message: string;
  /** What to write instead, when the data names it. */
  fix?: string;
}

export interface CheckResult {
  language: "css" | "tsx";
  summary: string;
  findings: CheckFinding[];
  /** Findings a `ds-allow` comment sanctioned. */
  allowed: number;
  /** Set when there were more findings than the answer carries. */
  truncated?: number;
  checked: CheckRule[];
  notChecked: string[];
}

/** The longest input the tool reads; the route's schema holds the same cap. */
export const CHECK_CODE_MAX_CHARS = 60_000;
const MAX_FINDINGS = 100;

const CSS_RULES: CheckRule[] = ["token-name", "raw-value", "icon-size", "restyle"];
const TSX_RULES: CheckRule[] = [
  "token-name",
  "restyle",
  "native-element",
  "prop-value",
  "prop-name",
  "deprecated",
  "key-listener",
];

const NOT_CHECKED = [
  "whether the action colour marks only actions, focus and checked or selected state",
  "whether props type-check (run the project's type check)",
  "raw values in inline style objects and CSS-in-JS",
  "how the screen holds up at phone and desktop widths, in light and dark",
];

/* ============================================
   Published data, indexed once
   ============================================ */

const TOKEN_NAMES = new Set<string>(Object.values(tokenRegistry).flat());
const COLOUR_TOKENS = new Set<string>(tokenRegistry.colour);

/** Hooks a consumer is told to set, which are not registry tokens. */
const PUBLIC_HOOKS = new Set(["--icon-size"]);

/** Base-theme light value → the tokens holding it, per token family. */
const VALUE_INDEX = (() => {
  const light = tokenValues[BASE_THEME_ID]?.light ?? {};
  const index = new Map<string, string[]>();
  for (const [name, value] of Object.entries(light)) {
    const key = `${familyOf(name)}:${normaliseValue(value)}`;
    const list = index.get(key) ?? [];
    list.push(name);
    index.set(key, list);
  }
  return index;
})();

type Family = "colour" | "spacing" | "radius" | "motion" | "typography" | "other";

function familyOf(token: string): Family {
  if (COLOUR_TOKENS.has(token)) return "colour";
  if (tokenRegistry.spacing.includes(token)) return "spacing";
  if (tokenRegistry.radius.includes(token)) return "radius";
  if (tokenRegistry.motion.includes(token)) return "motion";
  if (tokenRegistry.typography.includes(token)) return "typography";
  return "other";
}

function normaliseValue(value: string): string {
  const v = value.trim().toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(v);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  return v.replace(/\s+/g, " ");
}

function tokensHolding(family: Family, literal: string): string[] {
  return (VALUE_INDEX.get(`${family}:${normaliseValue(literal)}`) ?? []).slice(0, 3);
}

/** Every exported component by name, with the registry entry it belongs to. */
const COMPONENTS = new Map<string, { entry: ComponentApiEntry; api: ComponentExportApi }>();
for (const entry of componentApi) {
  for (const api of entry.exports) COMPONENTS.set(api.component, { entry, api });
}
const exists = (name: string) => COMPONENTS.has(name);

/** The component a hand-written element should be, keyed by tag. */
const NATIVE_REPLACEMENTS: Record<string, string[]> = {
  button: ["Button", "IconButton"],
  input: ["Input", "Checkbox", "RadioButton", "ToggleSwitch", "NumberInput", "Slider"],
  select: ["Dropdown", "Combobox"],
  textarea: ["Textarea"],
  table: ["Table", "DataTable"],
  dialog: ["Dialog"],
};

/** Attributes any element takes, never a typo of a prop. */
const COMMON_ATTRIBUTES = new Set([
  "id", "key", "ref", "role", "title", "name", "type", "value", "lang", "dir", "hidden",
  "style", "children", "className", "tabIndex", "href", "src", "alt", "label",
]);

/* ============================================
   Text helpers
   ============================================ */

function lineStarts(code: string): number[] {
  const starts = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === "\n") starts.push(i + 1);
  return starts;
}

function lineAt(starts: number[], offset: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

/** Blank comments to spaces, keeping every offset and newline in place. */
function blankComments(code: string, lineComments: boolean): string {
  let out = "";
  let i = 0;
  while (i < code.length) {
    if (code.startsWith("/*", i)) {
      const end = code.indexOf("*/", i + 2);
      const stop = end === -1 ? code.length : end + 2;
      out += code.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
    } else if (lineComments && code.startsWith("//", i) && code[i - 1] !== ":") {
      const end = code.indexOf("\n", i);
      const stop = end === -1 ? code.length : end;
      out += " ".repeat(stop - i);
      i = stop;
    } else {
      out += code[i];
      i += 1;
    }
  }
  return out;
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

function nearestToken(name: string): string | undefined {
  if (name.length > 60) return undefined;
  let best: string | undefined;
  let bestScore = Math.max(2, Math.floor(name.length / 4)) + 1;
  for (const token of TOKEN_NAMES) {
    if (Math.abs(token.length - name.length) >= bestScore) continue;
    const score = editDistance(name, token);
    if (score < bestScore) {
      bestScore = score;
      best = token;
    }
  }
  return best;
}

const quote = (list: string[]) => list.map((item) => `\`${item}\``).join(", ");

/* ============================================
   Token names (both languages)
   ============================================ */

function checkTokenNames(code: string, starts: number[], push: Push) {
  const declared = new Set<string>();
  for (const match of code.matchAll(/(?:^|[\s{;,'"])(--[\w-]+)\s*['"]?\s*:/g)) declared.add(match[1]);
  for (const match of code.matchAll(/var\(\s*(--[\w-]+)/g)) {
    const name = match[1];
    if (TOKEN_NAMES.has(name) || PUBLIC_HOOKS.has(name) || declared.has(name)) continue;
    const line = lineAt(starts, match.index);
    if (name.startsWith("--ds-")) {
      push({
        line,
        rule: "token-name",
        severity: "warning",
        message: `\`${name}\` is a component's internal hook, not a token, and can change in any release.`,
      });
      continue;
    }
    const near = nearestToken(name);
    push({
      line,
      rule: "token-name",
      severity: "error",
      message: `\`${name}\` is not a token, so the var() resolves to nothing.`,
      fix: near ? `Did you mean \`${near}\`? list_tokens has every name.` : "Find the token for the role with list_tokens.",
    });
  }
}

/* ============================================
   CSS
   ============================================ */

const MOTION_PROPS = /^(transition|animation)(-duration|-delay|-timing-function)?$/;
const TYPE_PROPS = /^(font-size|line-height|letter-spacing|font-weight)$/;
const SPACING_PROPS = /^(padding|margin|gap|row-gap|column-gap)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$|^(border-radius|border-(top|bottom|start|end)-(left|right|start|end)-radius)$/;

/** Drop what is never a finding: token references, fallbacks, arithmetic. */
function stripExempt(value: string): string {
  let v = value;
  for (let guard = 0; guard < 20 && /var\(/.test(v); guard += 1) {
    v = v.replace(/var\([^()]*\)/g, " ");
  }
  for (let guard = 0; guard < 20 && /(calc|min|max|clamp)\(/.test(v); guard += 1) {
    v = v.replace(/(calc|min|max|clamp)\([^()]*\)/g, " ");
  }
  return v;
}

function checkCss(code: string, starts: number[], push: Push) {
  const text = blankComments(code, false);
  checkTokenNames(text, starts, push);

  const stack: string[] = [];
  let segmentStart = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const end = text.indexOf(ch, i + 1);
      i = end === -1 ? text.length : end;
      continue;
    }
    if (ch === "{") {
      const selector = text.slice(segmentStart, i).trim();
      stack.push(selector);
      if (!selector.startsWith("@") && /\.ds-[\w-]/.test(selector)) {
        push({
          line: lineAt(starts, segmentStart + text.slice(segmentStart, i).search(/\S/)),
          rule: "restyle",
          severity: "error",
          message: `\`${selector.replace(/\s+/g, " ")}\` restyles a library component from outside.`,
          fix: "Change a token instead, or pick the variant or size prop that fits.",
        });
      }
      segmentStart = i + 1;
    } else if (ch === ";" || ch === "}") {
      checkDeclaration(text.slice(segmentStart, i), segmentStart, stack, starts, push);
      if (ch === "}") stack.pop();
      segmentStart = i + 1;
    }
  }
}

function checkDeclaration(raw: string, offset: number, stack: string[], starts: number[], push: Push) {
  const colon = raw.indexOf(":");
  if (colon === -1 || stack.length === 0) return;
  const property = raw.slice(0, colon).trim().toLowerCase();
  if (!/^-?[a-z][a-z-]*$/.test(property) || property.startsWith("--")) return;
  const value = stripExempt(raw.slice(colon + 1).replace(/!important/i, ""));
  const line = lineAt(starts, offset + raw.search(/\S/));
  const selector = stack.filter((s) => !s.startsWith("@")).join(" ");

  const raw_ = (family: Family, literal: string, what: string) => {
    const tokens = tokensHolding(family, literal);
    push({
      line,
      rule: "raw-value",
      severity: "error",
      message: `\`${property}: ${literal}\` is a raw ${what}; a token owns it, so a theme can move it.`,
      fix: tokens.length
        ? `${quote(tokens)} hold${tokens.length === 1 ? "s" : ""} that value in the base theme; pick by role, not by value.`
        : `Use the ${what} token for the role (list_tokens).`,
    });
  };

  const colour = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|lab|lch)\(/i.exec(value);
  if (colour) {
    const literal = colour[0].startsWith("#") ? colour[0] : value.trim();
    raw_("colour", literal, "colour");
    return;
  }
  if (MOTION_PROPS.test(property)) {
    const motion = /\b\d*\.?\d+m?s\b|\bcubic-bezier\(|\b(ease|ease-in|ease-out|ease-in-out|linear)\b/.exec(value);
    if (motion) raw_("motion", motion[0], "duration or easing");
    return;
  }
  if (TYPE_PROPS.test(property)) {
    const type = /(^|\s)(\d*\.?\d+(px|rem|em|%)?|bold|bolder|lighter|normal)(?=\s|$)/.exec(value.trim());
    if (!type) return;
    if (property === "font-size" && /icon|material-symbols/i.test(selector)) {
      push({
        line,
        rule: "icon-size",
        severity: "error",
        message: "An icon is sized with `--icon-size`, never `font-size`.",
        fix: "Set `--icon-size` to an `--icon-size-*` step.",
      });
      return;
    }
    raw_("typography", type[2], "type value");
    return;
  }
  if (SPACING_PROPS.test(property)) {
    for (const match of value.matchAll(/(?:^|\s)(\d*\.?\d+px)(?=\s|$)/g)) {
      if (match[1] === "0px" || match[1] === "1px") continue;
      raw_(property.includes("radius") ? "radius" : "spacing", match[1], property.includes("radius") ? "radius" : "spacing length");
      return;
    }
  }
}

/* ============================================
   TSX
   ============================================ */

interface JsxAttribute {
  name: string;
  /** A string literal value, when the attribute has one. */
  literal?: string;
}

/** Read one opening tag's attributes from just after its name to its `>`. */
function readAttributes(text: string, from: number): { attributes: JsxAttribute[]; end: number } {
  const attributes: JsxAttribute[] = [];
  let i = from;
  while (i < text.length) {
    const ch = text[i];
    if (ch === ">" || (ch === "/" && text[i + 1] === ">")) return { attributes, end: i };
    if (ch === "{") {
      i = skipBraces(text, i);
      continue;
    }
    const name = /^[A-Za-z_][\w:.-]*/.exec(text.slice(i, i + 80));
    if (!name) {
      i += 1;
      continue;
    }
    const attribute: JsxAttribute = { name: name[0] };
    i += name[0].length;
    const rest = /^\s*=\s*/.exec(text.slice(i, i + 20));
    if (rest) {
      i += rest[0].length;
      const open = text[i];
      if (open === '"' || open === "'") {
        const close = text.indexOf(open, i + 1);
        attribute.literal = text.slice(i + 1, close === -1 ? text.length : close);
        i = close === -1 ? text.length : close + 1;
      } else if (open === "{") {
        const end = skipBraces(text, i);
        const inner = /^\{\s*(["'`])([^"'`$]*)\1\s*\}$/.exec(text.slice(i, end));
        if (inner) attribute.literal = inner[2];
        i = end;
      }
    }
    attributes.push(attribute);
  }
  return { attributes, end: text.length };
}

/** The offset just past the brace that closes the one at `start`. */
function skipBraces(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      const close = text.indexOf(ch, i + 1);
      i = close === -1 ? text.length : close;
    } else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return text.length;
}

/** Local name → exported name, for everything imported from the package. */
function libraryImports(text: string): Map<string, string> {
  const names = new Map<string, string>();
  for (const match of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["'](rift-ds(?:\/[^"']*)?)["']/g)) {
    for (const part of match[1].split(",")) {
      const [exported, local] = part.replace(/^\s*type\s+/, "").split(/\s+as\s+/).map((s) => s.trim());
      if (exported) names.set(local || exported, exported);
    }
  }
  return names;
}

function checkTsx(code: string, starts: number[], push: Push) {
  const text = blankComments(code, true);
  checkTokenNames(text, starts, push);
  const imports = libraryImports(text);

  for (const match of text.matchAll(/(document|window)\s*\.\s*addEventListener\(\s*["'](keydown|keyup|keypress)["']/g)) {
    push({
      line: lineAt(starts, match.index),
      rule: "key-listener",
      severity: "error",
      message: `A \`${match[2]}\` listener on \`${match[1]}\` fights the library's own: it fires in text fields and takes Escape from open overlays.`,
      fix: "Bind the key with `useShortcut` from `rift-ds/behaviors/shortcuts`.",
    });
  }

  for (const match of text.matchAll(/<([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    const tag = match[1];
    const before = text.slice(Math.max(0, match.index - 1), match.index);
    if (/[\w)\]]/.test(before)) continue; // a comparison or a generic, not a tag
    const { attributes } = readAttributes(text, match.index + match[0].length);
    const line = lineAt(starts, match.index);

    if (/^[a-z]/.test(tag)) {
      const replacements = (NATIVE_REPLACEMENTS[tag] ?? []).filter(exists);
      if (replacements.length === 0) continue;
      if (tag === "input" && attributes.some((a) => a.name === "type" && a.literal === "hidden")) continue;
      push({
        line,
        rule: "native-element",
        severity: "warning",
        message: `A hand-written \`<${tag}>\`: the library has the component for it.`,
        fix: `Use ${quote(replacements)} (get_component has the props).`,
      });
      continue;
    }

    const exported = imports.get(tag.split(".")[0]);
    const component = exported ? COMPONENTS.get(exported) : undefined;
    if (!component || tag.includes(".")) continue;
    const { entry, api } = component;

    const deprecated = api.deprecated ?? entry.deprecated;
    if (deprecated) {
      push({ line, rule: "deprecated", severity: "warning", message: `\`${tag}\` is deprecated.`, fix: deprecated });
    }

    for (const attribute of attributes) {
      if (attribute.name === "style") {
        push({
          line,
          rule: "restyle",
          severity: "error",
          message: `\`style\` on \`${tag}\` restyles a library component from outside.`,
          fix: "Change a token instead, or pick the variant or size prop that fits.",
        });
        continue;
      }
      if (attribute.name === "className" && attribute.literal && /(^|\s)ds-/.test(attribute.literal)) {
        push({
          line,
          rule: "restyle",
          severity: "error",
          message: `\`className="${attribute.literal}"\` reaches for the library's own classes.`,
          fix: "Use the component's props; the ds- classes are internal.",
        });
        continue;
      }
      const prop = api.props.find((p) => p.name === attribute.name);
      if (prop) {
        if (prop.deprecated) {
          push({
            line,
            rule: "deprecated",
            severity: "warning",
            message: `\`${tag}\`'s \`${prop.name}\` prop is deprecated.`,
            fix: prop.deprecated,
          });
        }
        if (
          attribute.literal !== undefined &&
          prop.values?.length &&
          !prop.values.includes("string") &&
          !prop.values.includes(attribute.literal)
        ) {
          push({
            line,
            rule: "prop-value",
            severity: "error",
            message: `\`${tag}\` has no \`${prop.name}="${attribute.literal}"\`.`,
            fix: `One of ${quote(prop.values)}.`,
          });
        }
        continue;
      }
      const name = attribute.name;
      if (COMMON_ATTRIBUTES.has(name) || /^(on[A-Z]|aria-|data-)/.test(name) || name.length < 4) continue;
      const near = api.props.find((p) => !p.deprecated && editDistance(name, p.name) <= 2);
      if (near) {
        push({
          line,
          rule: "prop-name",
          severity: "warning",
          message: `\`${tag}\` has no \`${name}\` prop.`,
          fix: `Did you mean \`${near.name}\`?`,
        });
      }
    }
  }
}

/* ============================================
   The entry point
   ============================================ */

type Push = (finding: CheckFinding) => void;

/** Guess the language: TSX has imports, JSX or code; CSS has none of them. */
export function detectLanguage(code: string): "css" | "tsx" {
  return /\bimport\s|\bexport\s|=>|\breturn\b|<[A-Za-z][\w.]*[\s/>]/.test(code) ? "tsx" : "css";
}

export function checkCode(code: string, language?: "css" | "tsx"): CheckResult {
  const lang = language ?? detectLanguage(code);
  const source = code.slice(0, CHECK_CODE_MAX_CHARS);
  const starts = lineStarts(source);
  const lines = source.split("\n");
  const sanctioned = (line: number) =>
    /ds-allow/.test(lines[line - 1] ?? "") || /ds-allow/.test(lines[line - 2] ?? "");

  const findings: CheckFinding[] = [];
  const seen = new Set<string>();
  let allowed = 0;
  const push: Push = (finding) => {
    const key = `${finding.line}:${finding.rule}:${finding.message}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (sanctioned(finding.line)) allowed += 1;
    else findings.push(finding);
  };

  if (lang === "css") checkCss(source, starts, push);
  else checkTsx(source, starts, push);

  findings.sort((a, b) => a.line - b.line);
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.length - errors;
  const summary =
    findings.length === 0
      ? "No findings for the rules checked."
      : `${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}.`;

  return {
    language: lang,
    summary,
    findings: findings.slice(0, MAX_FINDINGS),
    allowed,
    ...(findings.length > MAX_FINDINGS ? { truncated: findings.length - MAX_FINDINGS } : {}),
    checked: lang === "css" ? CSS_RULES : TSX_RULES,
    notChecked: NOT_CHECKED,
  };
}
