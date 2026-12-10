import { getItem, removeItem, setItem } from "@/shared/storage";

import type { Case } from "./types";

const INDEX_KEY = "cases.v1.index";
const caseKey = (id: string) => `cases.v1.${id}`;

async function readIndex(): Promise<string[]> {
  try {
    const parsed: unknown = JSON.parse((await getItem(INDEX_KEY)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Every saved case. An entry that is missing or can't be read is skipped rather than failing the list. */
export async function loadCases(): Promise<Case[]> {
  const ids = await readIndex();
  const cases = await Promise.all(
    ids.map(async (id) => {
      try {
        const raw = await getItem(caseKey(id));
        const parsed = raw ? (JSON.parse(raw) as Case) : null;
        return parsed && parsed.id === id && parsed.deadline ? parsed : null;
      } catch {
        return null;
      }
    }),
  );
  return cases.filter((c): c is Case => c !== null);
}

/** Creates or replaces a case. */
export async function saveCase(item: Case): Promise<void> {
  await setItem(caseKey(item.id), JSON.stringify(item));
  const ids = await readIndex();
  if (!ids.includes(item.id)) {
    await setItem(INDEX_KEY, JSON.stringify([...ids, item.id]));
  }
}

export async function deleteCase(id: string): Promise<void> {
  const ids = await readIndex();
  await setItem(INDEX_KEY, JSON.stringify(ids.filter((other) => other !== id)));
  await removeItem(caseKey(id));
}
