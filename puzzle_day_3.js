function applyUpdate(record, patch) {
  const next = { ...record };

  for (const key of Object.keys(patch)) {
    const value = patch[key];
    if (key == "note" && value === "") {
      next.note = "";
      continue;
    }
    if (value == null || value === "") continue;
    if (key === "storeCategory") { 
      next[key] = String(value).startsWith("/") ? String(value).substring(1) : String(value);
    } else if (typeof value === "string") {
      next[key] = value.trim();
    } else {
      next[key] = value;
    }
  }
  return next;
}

const cases = [
  [
    "omit category",
    { storeCategory: "Lamps", price: 10, shelf: "A-1" },
    { price: 12 },
    { storeCategory: "Lamps", price: 12, shelf: "A-1" },
  ],
  [
    "clear the note",
    { note: "old", shelf: "A-1" },
    { note: "" },
    { note: "", shelf: "A-1" },
  ],
  ["shelf zero", { shelf: "A-1" }, { shelf: "0" }, { shelf: "0" }],
  ["price zero", { price: 10 }, { price: 0 }, { price: 0 }],
  [
    "one leading slash",
    { storeCategory: "Lamps" },
    { storeCategory: "/Lamps" },
    { storeCategory: "Lamps" },
  ],
  [
    "keep the inner slash",
    { storeCategory: "Lamps" },
    { storeCategory: "Men/Shirts" },
    { storeCategory: "Men/Shirts" },
  ],
  [
    "do not eat a trailing slash",
    { storeCategory: "Lamps" },
    { storeCategory: "Lamps/" },
    { storeCategory: "Lamps/" },
  ],
  [
    "null price is not a change",
    { price: 5, shelf: "A-1" },
    { price: null },
    { price: 5, shelf: "A-1" },
  ],
  [
    "trim the shelf only",
    { shelf: "A-1" },
    { shelf: "  b-2  " },
    { shelf: "b-2" },
  ],
  [
    "do not trim the category",
    { storeCategory: "Lamps" },
    { storeCategory: "  Sale  " },
    { storeCategory: "  Sale  " },
  ],
];

let failed = 0;
for (const [name, record, patch, expect] of cases) {
  const got = applyUpdate(record, patch);
  const ok = JSON.stringify(got) === JSON.stringify(expect);
  if (!ok) failed += 1;
  console.log((ok ? "PASS " : "FAIL ") + name);
  if (!ok) console.log("  got   ", JSON.stringify(got));
  if (!ok) console.log("  expect", JSON.stringify(expect));
}
console.log(failed === 0 ? "ALL PASS" : failed + " FAILED");
