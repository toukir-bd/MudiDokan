"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Barcode, Boxes, CircleDollarSign, ClipboardList, Menu, Plus, Search, ShoppingCart, Upload, X } from "lucide-react";

type Product = { id: string; name: string; sku: string; barcode: string; buyPrice: number; sellPrice: number; stock: number };
type CartLine = { productId: string; quantity: number };
type SaleLine = { productId: string; name: string; sku: string; quantity: number; unitPrice: number; unitCost: number };
type Sale = { id: string; number: string; createdAt: string; lines: SaleLine[]; total: number; profit: number };
type Page = "products" | "sell" | "sold";
const STORAGE_KEY = "mudi-dokan-local-v1";
const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: "BDT", maximumFractionDigits: 2 }).format(value);

export default function MudiDokanApp() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [page, setPage] = useState<Page>("products");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [draft, setDraft] = useState({ name: "", sku: "", barcode: "", buyPrice: "", sellPrice: "", stock: "" });
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { products?: Product[]; sales?: Sale[] };
        setProducts(parsed.products ?? []);
        setSales(parsed.sales ?? []);
      }
    } catch { setNotice("Could not read the saved browser data."); }
    finally { setStorageLoaded(true); }
  }, []);
  useEffect(() => { if (storageLoaded) localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, sales })); }, [products, sales, storageLoaded]);
  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), []);

  const filtered = useMemo(() => products.filter((p) => `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(query.toLowerCase())), [products, query]);
  const cartTotal = cart.reduce((sum, line) => sum + (products.find((p) => p.id === line.productId)?.sellPrice ?? 0) * line.quantity, 0);
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const addToCart = (product: Product) => {
    if (product.stock < 1) { setNotice(`${product.name} is out of stock.`); return; }
    setCart((current) => {
      const line = current.find((item) => item.productId === product.id);
      if (line && line.quantity >= product.stock) { setNotice(`Only ${product.stock} available.`); return current; }
      return line ? current.map((item) => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item) : [...current, { productId: product.id, quantity: 1 }];
    });
    setNotice(`${product.name} added to cart.`);
  };
  const addByCode = (code: string) => {
    const item = products.find((p) => p.barcode === code || p.sku.toLowerCase() === code.toLowerCase());
    if (item) { addToCart(item); setQuery(""); }
    else setNotice(`No product found for “${code}”.`);
  };
  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item: Product = { id: crypto.randomUUID(), name: draft.name.trim(), sku: draft.sku.trim(), barcode: draft.barcode.trim(), buyPrice: Number(draft.buyPrice), sellPrice: Number(draft.sellPrice), stock: Math.max(0, Math.floor(Number(draft.stock))) };
    if (!item.name || item.sellPrice < 0 || item.buyPrice < 0) return;
    if (item.sku && products.some((p) => p.sku.toLowerCase() === item.sku.toLowerCase())) { setNotice("That SKU is already in use."); return; }
    setProducts((current) => [item, ...current]); setDraft({ name: "", sku: "", barcode: "", buyPrice: "", sellPrice: "", stock: "" }); setShowForm(false); setNotice("Product saved.");
  }
  function importCsv(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = String(reader.result ?? "").split(/\r?\n/).filter(Boolean);
      const columns = (rows.shift() ?? "").split(",").map((value) => value.trim().toLowerCase());
      const index = (name: string, fallback: number) => { const found = columns.indexOf(name); return found < 0 ? fallback : found; };
      const parsed = rows.map((row, i) => {
        const values = row.match(/(?:"([^"]*(?:""[^"]*)*)"|([^,]*))(?:,|$)/g)?.map((value) => value.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim()) ?? row.split(",").map((value) => value.trim());
        const at = (name: string, fallback: number) => values[index(name, fallback)] ?? "";
        return { id: crypto.randomUUID(), name: at("name", 0), sku: at("sku", 1), barcode: at("barcode", 2), buyPrice: Number(at("buyprice", 3) || at("buy price", 3)) || 0, sellPrice: Number(at("sellprice", 4) || at("sell price", 4)) || 0, stock: Math.max(0, Math.floor(Number(at("stock", 5) || at("quantity", 5)) || 0)) };
      }).filter((item) => item.name);
      const incomingSkus = new Set(parsed.map((item) => item.sku.toLowerCase()).filter(Boolean));
      const clean = parsed.filter((item) => !item.sku || products.every((p) => p.sku.toLowerCase() !== item.sku.toLowerCase()));
      setProducts((current) => [...clean, ...current]); setNotice(`Imported ${clean.length} product${clean.length === 1 ? "" : "s"}${incomingSkus.size > clean.length ? `; skipped ${incomingSkus.size - clean.length} duplicate SKU(s)` : ""}.`);
    };
    reader.readAsText(file);
  }
  async function openScanner() {
    setCameraError(""); setCameraOpen(true);
    try {
      const detectorHost = window as Window & { BarcodeDetector?: new (options?: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> } };
      if (!detectorHost.BarcodeDetector) throw new Error("This browser does not support camera scanning. Enter the product code manually.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      const detector = new detectorHost.BarcodeDetector({ formats: ["qr_code", "ean_13", "ean_8", "code_128", "upc_a"] });
      const scan = async () => {
        if (!streamRef.current) return;
        const video = videoRef.current;
        if (video?.readyState === HTMLMediaElement.HAVE_ENOUGH_DATA) {
          const result = await detector.detect(video);
          if (result[0]?.rawValue) { streamRef.current.getTracks().forEach((track) => track.stop()); streamRef.current = null; setCameraOpen(false); addByCode(result[0].rawValue); return; }
        }
        window.setTimeout(() => void scan(), 220);
      };
      void scan();
    } catch (error) { setCameraError(error instanceof Error ? error.message : "Camera unavailable."); }
  }
  const finishSale = () => {
    if (!cart.length) return;
    if (cart.some((line) => line.quantity > (products.find((p) => p.id === line.productId)?.stock ?? 0))) { setNotice("Stock changed. Review the cart before checkout."); return; }
    const lines = cart.map((line) => { const p = products.find((item) => item.id === line.productId)!; return { productId: p.id, name: p.name, sku: p.sku, quantity: line.quantity, unitPrice: p.sellPrice, unitCost: p.buyPrice }; });
    const sale: Sale = { id: crypto.randomUUID(), number: `MD-${new Date().getFullYear()}-${String(sales.length + 1).padStart(4, "0")}`, createdAt: new Date().toISOString(), lines, total: lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0), profit: lines.reduce((sum, line) => sum + line.quantity * (line.unitPrice - line.unitCost), 0) };
    setProducts((current) => current.map((p) => { const line = cart.find((item) => item.productId === p.id); return line ? { ...p, stock: p.stock - line.quantity } : p; }));
    setSales((current) => [sale, ...current]); setCart([]); setPage("sold"); setNotice(`${sale.number} completed.`);
  };
  const closeScanner = () => { streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; setCameraOpen(false); };

  return <main className="min-h-screen bg-[#07100d] text-white">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 opacity-35" style={{ backgroundImage: "linear-gradient(rgb(187 255 0 / 5%) 1px, transparent 1px), linear-gradient(90deg, rgb(187 255 0 / 5%) 1px, transparent 1px)", backgroundSize: "4px 4px" }} />
    <div className="relative mx-auto flex min-h-screen max-w-[1600px]">
      <aside className="hidden w-[260px] shrink-0 border-r border-white/[.06] bg-white/[.015] p-5 lg:block">
        <div className="mb-10 px-2"><p className="text-[25px] font-light tracking-wide">Mudi<span className="text-[#bbff00]">Dokan</span></p><p className="mt-1 text-xs tracking-[.18em] text-white/40">STORE WORKSPACE</p></div>
        <nav className="space-y-2" aria-label="Main navigation">
          {([{ id: "products", label: "Products", Icon: Boxes }, { id: "sell", label: "Sell", Icon: ShoppingCart }, { id: "sold", label: "Sold", Icon: ClipboardList }] as const).map(({ id, label, Icon }) => <button key={id} onClick={() => setPage(id)} className={`flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-left text-sm transition ${page === id ? "bg-[#bbff00]/10 text-[#bbff00]" : "text-white/60 hover:bg-white/5 hover:text-white"}`}><span className={`grid size-9 place-items-center rounded-full ${page === id ? "bg-[#bbff00]/15" : "bg-white/5"}`}><Icon size={17} /></span>{label}{id === "sell" && cart.length > 0 && <span className="ml-auto rounded-full bg-[#bbff00] px-2 py-0.5 text-xs font-semibold text-[#07100d]">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}</button>)}
        </nav>
        <div className="mt-10 rounded-2xl border border-white/[.06] bg-white/[.025] p-4 text-xs leading-5 text-white/45"><p className="mb-1 text-white/75">Local workspace</p>Data currently stays in this browser. Connect Supabase before using this across devices or with multiple staff.</div>
      </aside>
      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-white/[.06] bg-[#07100d]/80 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-[#bbff00]/10 text-[#bbff00] lg:hidden"><Menu size={18} /></span><div><p className="text-sm font-medium">{page === "products" ? "Product Inventory" : page === "sell" ? "New Sale" : "Sold Items"}</p><p className="text-xs text-white/40">MudiDokan · Store Workspace</p></div></div>
          <label className="hidden h-10 w-[min(36vw,370px)] items-center gap-2 rounded-full border border-white/[.07] bg-black/10 px-3 text-white/50 sm:flex"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, SKU, barcode" className="w-full bg-transparent text-sm outline-none placeholder:text-white/35" /></label>
        </header>
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
          {notice && <div role="status" className="mb-5 flex items-center justify-between rounded-xl border border-[#bbff00]/15 bg-[#bbff00]/[.06] px-4 py-3 text-sm text-white/80">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss" className="ml-4 text-white/50"><X size={16} /></button></div>}
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-light tracking-wide sm:text-[42px]">{page === "products" ? "Products" : page === "sell" ? "Sell products" : "Sold"}</h1><p className="mt-1 text-sm text-white/55 sm:text-base">{page === "products" ? "Keep prices and available quantities up to date." : page === "sell" ? "Scan a product or find it by name or code." : "Completed sales and the items included in each sale."}</p></div>{page === "products" && <div className="flex gap-2"><label className="aos-button aos-button--neutral cursor-pointer"><Upload size={15} />Import CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => { importCsv(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label><button onClick={() => setShowForm(true)} className="aos-button aos-button--primary"><Plus size={16} />Add product</button></div>}{page === "sell" && <button onClick={() => void openScanner()} className="aos-button aos-button--primary"><Barcode size={16} />Scan code</button>}</div>
          <div className="mb-6 grid gap-3 sm:grid-cols-3"><Metric label="Products" value={String(products.length)} icon={<Boxes size={17} />} /><Metric label="Units in stock" value={String(totalStock)} icon={<ClipboardList size={17} />} /><Metric label="Sales recorded" value={String(sales.length)} icon={<CircleDollarSign size={17} />} /></div>
          <label className="mb-5 flex h-11 items-center gap-2 rounded-full border border-white/[.07] bg-black/10 px-3 text-white/45 sm:hidden"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products or codes" className="w-full bg-transparent text-sm outline-none placeholder:text-white/35" /></label>
          {page === "products" && <div className="overflow-hidden rounded-2xl border border-white/[.06] bg-white/[.02]"><div className="grid grid-cols-[minmax(160px,2fr)_1fr_1fr_1fr_90px] gap-3 bg-[#bbff00]/[.05] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-white/55 sm:px-5"><span>Product</span><span>SKU / Barcode</span><span>Bought</span><span>Selling</span><span>Available</span></div>{filtered.length ? filtered.map((item) => <div key={item.id} className="grid grid-cols-[minmax(160px,2fr)_1fr_1fr_1fr_90px] items-center gap-3 border-t border-white/[.05] px-4 py-4 text-sm sm:px-5"><span className="min-w-0"><span className="block truncate font-medium">{item.name}</span><span className="text-xs text-white/40">{item.barcode || "No barcode"}</span></span><span className="truncate text-white/55">{item.sku || "—"}</span><span>{money(item.buyPrice)}</span><span>{money(item.sellPrice)}</span><span className={item.stock < 5 ? "text-amber-300" : "text-white/75"}>{item.stock}</span></div>) : <Empty title="No products yet" detail="Add a product or import a CSV to start tracking inventory." />}</div>}
          {page === "sell" && <div className="grid gap-5 xl:grid-cols-[1fr_390px]"><div className="min-w-0"><div className="mb-3 flex gap-2"><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && query.trim()) addByCode(query.trim()); }} placeholder="Enter product name, SKU, or scanned code" className="h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-black/15 px-4 text-sm outline-none focus:border-[#bbff00]/35" /><button onClick={() => query.trim() && addByCode(query.trim())} className="aos-button aos-button--neutral">Add code</button></div><div className="grid gap-3 sm:grid-cols-2">{filtered.map((item) => <button key={item.id} onClick={() => addToCart(item)} disabled={!item.stock} className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4 text-left transition hover:border-[#bbff00]/25 disabled:opacity-40"><span className="flex justify-between gap-2"><span className="font-medium">{item.name}</span><Plus size={17} className="shrink-0 text-[#bbff00]" /></span><span className="mt-3 flex justify-between text-sm text-white/55"><span>{money(item.sellPrice)}</span><span>{item.stock} available</span></span></button>)}</div>{!filtered.length && <Empty title="No matching products" detail="Add products to inventory before starting a sale." />}</div><div className="h-fit rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg">Cart</h2><span className="text-xs text-white/45">{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span></div>{cart.length ? <div className="space-y-3">{cart.map((line) => { const p = products.find((item) => item.id === line.productId); if (!p) return null; return <div key={line.productId} className="flex items-center gap-3 border-b border-white/[.05] pb-3"><div className="min-w-0 flex-1"><p className="truncate text-sm">{p.name}</p><p className="text-xs text-white/45">{money(p.sellPrice)} each</p></div><div className="flex items-center gap-2"><button aria-label={`Remove one ${p.name}`} onClick={() => setCart((current) => current.flatMap((item) => item.productId !== p.id ? [item] : item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : []))} className="grid size-7 place-items-center rounded-full bg-white/[.06]">−</button><span className="w-5 text-center text-sm">{line.quantity}</span><button aria-label={`Add one ${p.name}`} onClick={() => addToCart(p)} className="grid size-7 place-items-center rounded-full bg-white/[.06]">+</button></div><span className="w-20 text-right text-sm">{money(p.sellPrice * line.quantity)}</span></div>; })}<div className="flex justify-between pt-1 text-base font-semibold"><span>Total</span><span>{money(cartTotal)}</span></div><button onClick={finishSale} className="aos-button aos-button--primary mt-2 w-full justify-center">Complete sale</button></div> : <p className="py-7 text-center text-sm text-white/45">Cart is empty. Select a product to add it.</p>}</div></div>}
          {page === "sold" && <div className="space-y-3">{sales.length ? sales.map((sale) => <article key={sale.id} className="rounded-2xl border border-white/[.06] bg-white/[.02] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.06] pb-3"><div><h2 className="font-medium">{sale.number}</h2><p className="text-xs text-white/45">{new Date(sale.createdAt).toLocaleString()}</p></div><div className="text-right"><p className="font-semibold">{money(sale.total)}</p><p className="text-xs text-emerald-300">Profit {money(sale.profit)}</p></div></div><div className="mt-3 space-y-2">{sale.lines.map((line, index) => <div key={`${line.productId}-${index}`} className="flex justify-between gap-3 text-sm text-white/70"><span>{line.name} <span className="text-white/40">× {line.quantity}</span></span><span>{money(line.unitPrice * line.quantity)}</span></div>)}</div></article>) : <Empty title="No completed sales" detail="Complete a sale and it will appear here." />}</div>}
        </div>
      </section>
    </div>
    {showForm && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><form onSubmit={saveProduct} className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0b1510] p-5 shadow-2xl sm:p-7"><div className="mb-6 flex items-center justify-between"><div><h2 className="text-2xl font-light">Add product</h2><p className="mt-1 text-sm text-white/45">Enter product details and starting stock.</p></div><button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="grid size-10 place-items-center rounded-full bg-white/[.05]"><X size={18} /></button></div><div className="grid gap-4 sm:grid-cols-2">{([ ["name", "Product name", "text"], ["sku", "SKU", "text"], ["barcode", "Barcode / QR value", "text"], ["buyPrice", "Bought price", "number"], ["sellPrice", "Selling price", "number"], ["stock", "Opening quantity", "number"] ] as const).map(([field, label, type]) => <label key={field} className={`block text-xs font-medium text-white/65 ${field === "name" ? "sm:col-span-2" : ""}`}>{label}<input required={field === "name" || field === "sellPrice" || field === "stock"} type={type} min={type === "number" ? "0" : undefined} step={type === "number" && field !== "stock" ? "0.01" : undefined} value={draft[field]} onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/15 px-3 text-sm text-white outline-none focus:border-[#bbff00]/35" /></label>)}</div><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="aos-button aos-button--neutral">Cancel</button><button className="aos-button aos-button--primary">Save product</button></div></form></div>}
    {cameraOpen && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4"><div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0b1510] p-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl">Scan product code</h2><button onClick={closeScanner} aria-label="Close scanner" className="grid size-9 place-items-center rounded-full bg-white/[.05]"><X size={17} /></button></div><video ref={videoRef} playsInline muted className="aspect-video w-full rounded-xl bg-black object-cover" />{cameraError && <p role="alert" className="mt-3 text-sm text-amber-200">{cameraError}</p>}<p className="mt-3 text-xs text-white/45">Point the camera at a QR code or supported barcode associated with a product.</p></div></div>}
  </main>;
}

function Metric({ label, value, icon }: { label: string; value: string; icon: ReactNode }) { return <div className="flex items-center gap-3 rounded-2xl border border-white/[.06] bg-white/[.02] p-4"><span className="grid size-10 place-items-center rounded-full bg-[#bbff00]/10 text-[#bbff00]">{icon}</span><div><p className="text-xs text-white/45">{label}</p><p className="mt-1 text-xl font-medium">{value}</p></div></div>; }
function Empty({ title, detail }: { title: string; detail: string }) { return <div className="rounded-2xl border border-dashed border-white/10 px-5 py-12 text-center"><span className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-[#bbff00]/10 text-[#bbff00]"><Boxes size={19} /></span><p className="font-medium">{title}</p><p className="mx-auto mt-1 max-w-sm text-sm text-white/45">{detail}</p></div>; }
