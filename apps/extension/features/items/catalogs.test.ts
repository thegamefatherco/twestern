import { expect, test } from "bun:test";

import { sampleItem } from "@western/inventory/sample";

import { addCatalog, marketOf, readStoredCatalog } from "./catalogs.ts";

const EMPTY = { items: [], sets: [] };

test("worlds of one market share their items", () => {
  expect(marketOf("ro16.the-west.ro")).toBe("the-west.ro");
  expect(marketOf("br1.the-west.com.br")).toBe("the-west.com.br");
});

test("stores the items as text, which takes far less memory", () => {
  const catalog = { items: [sampleItem({ id: 1, slot: "head" })], sets: [] };
  const stored = addCatalog({}, "the-west.ro", catalog, 1)["the-west.ro"];
  expect(typeof stored?.json).toBe("string");
  expect(stored && readStoredCatalog(stored)).toEqual(catalog);
});

test("keeps the two markets opened last", () => {
  let catalogs = addCatalog({}, "the-west.ro", EMPTY, 1);
  catalogs = addCatalog(catalogs, "the-west.de", EMPTY, 2);
  catalogs = addCatalog(catalogs, "the-west.ro", EMPTY, 3);
  catalogs = addCatalog(catalogs, "the-west.net", EMPTY, 4);
  expect(Object.keys(catalogs).toSorted()).toEqual([
    "the-west.net",
    "the-west.ro",
  ]);
});
