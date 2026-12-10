import { getBundledRules } from "@/features/routing";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { caseFromDraft } from "../logic";
import { deleteCase, loadCases, saveCase } from "../store";
import { sentDraft } from "./fixtures";

const rules = getBundledRules();
const make = (id: string) => {
  const item = caseFromDraft(rules, sentDraft(), new Date(2026, 11, 2), id);
  if (!item) {
    throw new Error("expected a case");
  }
  return item;
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

it("saves, updates and loads cases", async () => {
  await saveCase(make("a"));
  await saveCase(make("b"));
  await saveCase({ ...make("a"), status: "fixed" });
  const cases = await loadCases();
  expect(cases.map((c) => [c.id, c.status])).toEqual([
    ["a", "fixed"],
    ["b", "waiting"],
  ]);
});

it("skips entries that are missing or unreadable", async () => {
  await saveCase(make("a"));
  await AsyncStorage.setItem("cases.v1.index", JSON.stringify(["a", "gone", "bad"]));
  await AsyncStorage.setItem("cases.v1.bad", "{not json");
  expect((await loadCases()).map((c) => c.id)).toEqual(["a"]);
});

it("survives a corrupt index", async () => {
  await AsyncStorage.setItem("cases.v1.index", "oops");
  expect(await loadCases()).toEqual([]);
});

it("deletes a case", async () => {
  await saveCase(make("a"));
  await saveCase(make("b"));
  await deleteCase("a");
  expect((await loadCases()).map((c) => c.id)).toEqual(["b"]);
  expect(await AsyncStorage.getItem("cases.v1.a")).toBeNull();
});
