import { useEffect, useState } from "react";

const SERVER = process.env.REACT_APP_SERVER_URL || "http://localhost:4000";

const categories = ["Headphones", "Speakers", "Shirts", "Lamps"];

const field = "w-full min-w-24 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";
const btn = "rounded-md px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50";
const primary = `${btn} bg-indigo-600 text-white hover:bg-indigo-700`;
const plain = `${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`;

// One helper for every API call
async function api(path, method = "GET", body) {
  const res = await fetch(SERVER + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

// Returns a message if the form is invalid
function check({ title, price, storeCategory }) {
  if (!title?.trim()) return "Enter a title.";
  if (String(price ?? "").trim() === "" || !(Number(price) >= 0)) return "Enter a price of 0 or more.";
  if (!storeCategory) return "Select a category.";
}

export default function TablePage() {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState(null); // row being edited
  const [product, setProduct] = useState(null); // product being added
  const [skuSearch, setSkuSearch] = useState("");
  const [barcodeSearch, setBarcodeSearch] = useState("");
  const [applied, setApplied] = useState({ by: "", term: "" }); // set on Search click
  const [history, setHistory] = useState(null); // { part, logs }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Shows errors and blocks double clicks
  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Gets { parts, barcodes } and attaches each barcode to its part
  async function load() {
    const data = await api("/parts");
    if (!Array.isArray(data.parts)) throw new Error("The server did not return a list of parts.");
    setRows(data.parts.map((part) => ({
      ...part,
      barcodes: (data.barcodes ?? []).filter((b) => b.productId === part._id),
    })));
  }

  useEffect(() => { run(load); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const search = (by, text) => setApplied({ by, term: text.trim().toUpperCase() });

  const clearSearch = () => {
    setSkuSearch("");
    setBarcodeSearch("");
    setApplied({ by: "", term: "" });
  };

  const visible = rows.filter((row) => {
    if (!applied.term) return true;
    if (applied.by === "sku") return row.sku.toUpperCase().includes(applied.term);
    return row.barcodes.some((b) => b.code.toUpperCase().includes(applied.term));
  });

  const add = () => {
    const problem = check(product);
    if (problem) return setError(problem);
    run(async () => {
      await api("/parts", "POST", product);
      setProduct(null);
      clearSearch();
      await load();
    });
  };

  // Saves only what changed: part fields and shelves have their own routes
  const save = () => {
    const problem = check(draft);
    if (problem) return setError(problem);
    const old = rows.find((r) => r.sku === draft.sku);
    run(async () => {
      const changes = {};
      for (const key of ["title", "price", "storeCategory", "status"]) {
        if (String(draft[key] ?? "") !== String(old[key] ?? "")) changes[key] = draft[key];
      }
      if (Object.keys(changes).length) {
        await api(`/parts/${encodeURIComponent(draft.sku)}`, "PATCH", changes);
      }
      for (const b of draft.barcodes) {
        const before = old.barcodes.find((o) => o._id === b._id);
        if (b.shelf !== before?.shelf) {
          await api(`/barcodes/${encodeURIComponent(b.code)}`, "PATCH", { shelf: b.shelf ?? "" });
        }
      }
      setDraft(null);
      await load();
    });
  };

  const setShelf = (id, shelf) =>
    setDraft({ ...draft, barcodes: draft.barcodes.map((b) => (b._id === id ? { ...b, shelf } : b)) });

  const showLogs = (sku) =>
    run(async () => setHistory(await api(`/parts/${encodeURIComponent(sku)}`)));

  function input(values, setValues, key) {
    const props = {
      className: field,
      "aria-label": key,
      value: values[key] ?? "",
      onChange: (e) => setValues({ ...values, [key]: e.target.value }),
    };

    if (key === "status")
      return (
        <select {...props} value={values.status ?? "draft"}>
          <option>draft</option>
          <option>ended</option>
        </select>
      );

    if (key === "storeCategory") {
      // Keeps an older category that isn't in the list
      const names = [...new Set([...categories, values.storeCategory])].filter(Boolean);
      return (
        <select {...props}>
          <option value="">Select category</option>
          {names.map((name) => <option key={name}>{name}</option>)}
        </select>
      );
    }

    return <input {...props} placeholder={key} type={key === "price" ? "number" : "text"} min="0" step="any" />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 text-slate-800">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Parts</h1>
        <button className={primary} onClick={() => setProduct({})}>Add product</button>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <form className="flex flex-1 gap-2"
          onSubmit={(e) => { e.preventDefault(); setBarcodeSearch(""); search("sku", skuSearch); }}>
          <input className={field} aria-label="Search by SKU" placeholder="Search by SKU"
            value={skuSearch} onChange={(e) => setSkuSearch(e.target.value)} />
          <button className={primary}>Search</button>
        </form>
        <form className="flex flex-1 gap-2"
          onSubmit={(e) => { e.preventDefault(); setSkuSearch(""); search("barcode", barcodeSearch); }}>
          <input className={field} aria-label="Search by barcode" placeholder="Search by barcode"
            value={barcodeSearch} onChange={(e) => setBarcodeSearch(e.target.value)} />
          <button className={primary}>Search</button>
        </form>
        <button className={plain} onClick={clearSearch}>Show all</button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {product && (
        <div className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-5">
          {["title", "price", "storeCategory", "status", "barcode", "shelf"].map((key) => (
            <div key={key}>{input(product, setProduct, key)}</div>
          ))}
          <div className="flex gap-2 sm:col-span-5">
            <button className={primary} onClick={add} disabled={busy}>Save</button>
            <button className={plain} onClick={() => setProduct(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              {["SKU", "Title", "Price", "Category", "Codes", "Status", "Barcode", "Shelf", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visible.map((row) => {
              const editing = draft?.sku === row.sku;
              return (
                <tr key={row.sku} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{row.sku}</td>
                  {["title", "price", "storeCategory"].map((key) => (
                    <td key={key} className="px-4 py-3">
                      {editing ? input(draft, setDraft, key) : row[key]}
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-4 py-3">{[row.category, row.type].filter(Boolean).join("-")}</td>
                  <td className="px-4 py-3">
                    {editing ? input(draft, setDraft, "status") : (
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        row.status === "ended" ? "bg-slate-200 text-slate-600" : "bg-amber-100 text-amber-800"
                      }`}>
                        {row.status ?? "draft"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{row.barcodes.map((b) => b.code).join(", ") || "-"}</td>
                  <td className="px-4 py-3">
                    {editing && draft.barcodes.length ? (
                      draft.barcodes.map((b) => (
                        <input key={b._id} className={field} aria-label={`Shelf for ${b.code}`}
                          placeholder="shelf" value={b.shelf ?? ""} onChange={(e) => setShelf(b._id, e.target.value)} />
                      ))
                    ) : (
                      row.barcodes.map((b) => b.shelf || "-").join(", ") || "-"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {editing ? (
                        <>
                          <button className={primary} onClick={save} disabled={busy}>Save</button>
                          <button className={plain} onClick={() => setDraft(null)}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button className={plain} onClick={() => setDraft(row)}>Edit</button>
                          <button className={plain} onClick={() => showLogs(row.sku)} disabled={busy}>Logs</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                {busy ? "Loading..." : "No parts found."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {history && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" aria-label="Part logs"
            className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 text-sm shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Logs for {history.part?.sku}</h2>
              <button className={plain} onClick={() => setHistory(null)}>Close</button>
            </div>
            {history.barcodes?.map((b) => (
              <p key={b._id} className="pb-2">Barcode <b>{b.code}</b>, shelf: {b.shelf || "not set"}</p>
            ))}
            {!history.logs?.length && <p className="text-slate-500">No changes yet.</p>}
            {history.logs?.map((log) => (
              <div key={log._id} className="border-t border-slate-200 py-2">
                <p><b>{log.field}</b>: {String(log.oldValue ?? "empty")} → {String(log.newValue ?? "empty")}</p>
                <p className="text-xs text-slate-500">{new Date(log.when).toLocaleString()} by {log.who}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}