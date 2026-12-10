import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import en from "../resources/en.json";
import es from "../resources/es.json";
import zhHans from "../resources/zh-Hans.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "string") {
      out.set(prefix + key, value);
    } else {
      for (const [k, v] of flatten(value, `${prefix}${key}.`)) {
        out.set(k, v);
      }
    }
  }
  return out;
}

const variables = (text: string) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();

const english = flatten(en as Tree);
const translations = { es: flatten(es as Tree), "zh-Hans": flatten(zhHans as Tree) };

describe.each(Object.entries(translations))("%s", (_language, strings) => {
  it("has exactly the English keys", () => {
    expect([...strings.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it("uses the same {{variables}} as English", () => {
    const mismatched = [...english].filter(([key, text]) => {
      const other = strings.get(key);
      return other !== undefined && variables(other).join() !== variables(text).join();
    });
    expect(mismatched.map(([key]) => key)).toEqual([]);
  });

  it("has no empty strings", () => {
    expect([...strings].filter(([, text]) => !text.trim()).map(([key]) => key)).toEqual([]);
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === "__tests__" ? [] : sourceFiles(path);
    }
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

it("defines every key the code asks for by name", () => {
  const sections = new Set([...english.keys()].map((key) => key.split(".")[0]));
  const used = new Set<string>();
  for (const file of sourceFiles(join(__dirname, "../../.."))) {
    const code = readFileSync(file, "utf8");
    for (const match of code.matchAll(/["'`]([a-zA-Z]+\.[a-zA-Z_]+[a-zA-Z0-9_]*)["'`]/g)) {
      if (sections.has(match[1].split(".")[0])) {
        used.add(match[1]);
      }
    }
  }
  expect([...used].filter((key) => !english.has(key)).sort()).toEqual([]);
});
