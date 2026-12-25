"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Barcode, Boxes, Check, ClipboardList, Menu, Plus, Search, ShoppingCart, Upload, X } from "lucide-react";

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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [draft, setDraft] = useState({ name: "", sku: "", barcode: "", buyPrice: "", sellPrice: "", stock: "" });
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as { products?: Product[]; sales?: Sale[] };
          setProducts(parsed.products ?? []);
          setSales(parsed.sales ?? []);
        }
      } catch { setNotice("Could not read the saved browser data."); }
      finally { setStorageLoaded(true); }
    }, 0);
    return () => window.clearTimeout(timer);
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
      const parsed = rows.map((row) => {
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

  const navItems = [{ id: "products", label: "Products", Icon: Boxes }, { id: "sell", label: "Sell", Icon: ShoppingCart }, { id: "sold", label: "Sales", Icon: ClipboardList }] as const;
  const sidebar = <aside className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col bg-primary/3 px-4 py-5 shadow-xl backdrop-blur-[50px] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${mobileNavOpen ? "translate-x-0" : "-translate-x-full"}`}>
    <div className="mb-8 flex items-center justify-between px-2"><div><p className="text-[25px] font-light tracking-wide">Mudi<span className="text-primary">Dokan</span></p><p className="mt-1 text-xs font-semibold tracking-[.18em] text-white/40">STORE WORKSPACE</p></div><button className="grid size-9 place-items-center rounded-full text-white/55 hover:bg-white/5 lg:hidden" aria-label="Close menu" onClick={() => setMobileNavOpen(false)}><X size={18} /></button></div>
    <nav aria-label="Main navigation" className="flex-1 space-y-1">{navItems.map(({ id, label, Icon }) => { const active = page === id; return <button key={id} type="button" aria-current={active ? "page" : undefined} onClick={() => { setPage(id); setMobileNavOpen(false); }} className={`group flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-full px-1 pe-6 text-left text-sm font-semibold tracking-wide transition ${active ? "bg-primary/10 text-primary" : "bg-secondary text-white/65 hover:bg-secondary/65 hover:text-white"}`}><span className={`grid size-10 shrink-0 place-items-center rounded-full ${active ? "bg-primary/20 text-primary" : "bg-primary/10 text-white/60 group-hover:text-white"}`}><Icon size={18} strokeWidth={1.65} /></span>{label}{id === "sell" && cart.length > 0 && <span className="ml-auto mr-2 grid min-w-6 place-items-center rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-secondary">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}</button>; })}</nav>
    <div className="mt-5 rounded-[28px] bg-white/[.03] p-4 text-xs font-medium leading-5 tracking-wide text-white/45"><p className="mb-1 text-sm font-semibold text-white/75">Store workspace</p>Manage your products, checkout, and daily sales in one place.</div>
  </aside>;

  return <main className="relative min-h-screen overflow-x-clip bg-secondary text-white">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(rgb(187 255 0 / 7%) 1px, transparent 1px), linear-gradient(90deg, rgb(187 255 0 / 7%) 1px, transparent 1px)", backgroundSize: "3px 3px" }} />
    <div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-0 h-[300px] w-[800px] rounded-full bg-primary/5 blur-[140px]" />
    <div aria-hidden="true" className="pointer-events-none fixed bottom-0 right-0 z-0 h-[300px] w-[800px] rounded-full bg-primary/5 blur-[140px]" />
    {mobileNavOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setMobileNavOpen(false)} />}
    <div className="relative flex min-h-screen">{sidebar}
      <section className="relative min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-primary/[.04] bg-primary/5 px-4 backdrop-blur-[100px] sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3"><button className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-white/75 lg:hidden" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={19} /></button><div className="min-w-0"><p className="truncate text-[18px] font-medium tracking-wide">{page === "products" ? "Product Inventory" : page === "sell" ? "New Sale" : "Sales History"}</p><p className="hidden text-sm font-semibold tracking-[.35px] text-white/60 sm:block">MudiDokan · Store workspace</p></div></div>
          <label className="hidden h-12 w-[min(42vw,420px)] items-center gap-2 rounded-full bg-secondary ps-1 pe-4 text-white/75 md:flex"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-white"><Search size={19} strokeWidth={1.65} /></span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products or scan a code" className="w-full bg-transparent text-sm font-semibold tracking-[.5px] text-white outline-none placeholder:text-primary/40" /></label>
        </header>
        <div className="relative mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:pb-20 lg:pt-12">
          {notice && <div role="status" className="mb-5 flex items-center justify-between rounded-xl border border-[#bbff00]/15 bg-[#bbff00]/[.06] px-4 py-3 text-sm text-white/80">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss" className="ml-4 text-white/50"><X size={16} /></button></div>}
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[42px] font-extralight leading-[1.2] tracking-wide sm:text-[45px]">{page === "products" ? "Products" : page === "sell" ? "Sell products" : "Sales"}</h1><p className="mt-1 max-w-5xl text-base tracking-wide text-white/65 sm:text-xl">{page === "products" ? "Keep prices and available quantities up to date." : page === "sell" ? "Scan a product or find it by name or code." : "Completed sales and the items included in each sale."}</p></div>{page === "products" && <div className="flex flex-wrap gap-2"><label className="workspace-button workspace-button--neutral cursor-pointer"><span className="workspace-button__icon"><Upload size={17} /></span>Import CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => { importCsv(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label><button onClick={() => setShowForm(true)} className="workspace-button workspace-button--primary"><span className="workspace-button__icon"><Plus size={18} /></span>Add product</button></div>}{page === "sell" && <button onClick={() => void openScanner()} className="workspace-button workspace-button--info"><span className="workspace-button__icon"><Barcode size={18} /></span>Scan code</button>}</div>
          <div className="mb-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-3"><Metric label="Products" value={String(products.length)} /><Metric label="Units in stock" value={String(totalStock)} tone="green" /><Metric label="Sales recorded" value={String(sales.length)} tone="blue" /></div>
          <label className="mb-5 flex h-11 items-center gap-2 rounded-full border border-white/[.07] bg-black/10 px-3 text-white/45 md:hidden"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products or codes" className="w-full bg-transparent text-sm outline-none placeholder:text-white/35" /></label>
          {page === "products" && <div className="overflow-x-auto rounded-2xl bg-white/1.5 text-sm tracking-wide backdrop-blur-[.80px]">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-primary/6 text-[13px] font-normal uppercase tracking-[.5px] text-white backdrop-blur-[.55px]">
                <tr><th scope="col" className="px-4 py-3">Product</th><th scope="col" className="px-4 py-3">SKU / Barcode</th><th scope="col" className="px-4 py-3">Bought</th><th scope="col" className="px-4 py-3">Selling</th><th scope="col" className="px-4 py-3 text-right">Available</th></tr>
              </thead>
              <tbody className="divide-y divide-primary/5">
                {filtered.length ? filtered.map((item) => <tr key={item.id} className="font-medium tracking-wider backdrop-blur-[.55px] transition-colors hover:bg-white/1.5 [&_td]:!py-2">
                  <td className="px-4 py-4"><p className="font-semibold text-white">{item.name}</p><p className="mt-1 text-xs font-semibold tracking-wide text-white/50">{item.barcode || "No barcode"}</p></td>
                  <td className="px-4 py-4 text-white/75">{item.sku || "—"}</td>
                  <td className="px-4 py-4 text-white/75">{money(item.buyPrice)}</td>
                  <td className="px-4 py-4 text-white/75">{money(item.sellPrice)}</td>
                  <td className={`px-4 py-4 text-right font-semibold ${item.stock < 5 ? "text-amber-300" : "text-white/85"}`}>{item.stock}</td>
                </tr>) : <tr><td colSpan={5} className="px-4 py-8 text-center text-sm font-semibold tracking-wide text-white/60">{query.trim() ? "No products match your search." : "No products yet. Add a product or import a CSV to start tracking inventory."}</td></tr>}
              </tbody>
            </table>
          </div>}          {page === "sell" && <div className="grid gap-5 xl:grid-cols-[1fr_390px]"><div className="min-w-0"><div className="mb-3 flex gap-2"><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && query.trim()) addByCode(query.trim()); }} placeholder="Enter product name, SKU, or scanned code" className="h-12 min-w-0 flex-1 rounded-[18px] border border-white/10 bg-black/15 px-4 text-sm outline-none focus:border-[#bbff00]/35" /><button onClick={() => query.trim() && addByCode(query.trim())} className="workspace-button workspace-button--info"><span className="workspace-button__icon"><Barcode size={17} /></span>Add code</button></div><div className="grid gap-3 sm:grid-cols-2">{filtered.map((item) => <button key={item.id} onClick={() => addToCart(item)} disabled={!item.stock} className="rounded-[36px] bg-white/[.03] p-4 text-left transition hover:border-[#bbff00]/25 disabled:opacity-40"><span className="flex justify-between gap-2"><span className="font-medium">{item.name}</span><Plus size={17} className="shrink-0 text-[#bbff00]" /></span><span className="mt-3 flex justify-between text-sm text-white/55"><span>{money(item.sellPrice)}</span><span>{item.stock} available</span></span></button>)}</div>{!filtered.length && <Empty title="No matching products" detail="Add products to inventory before starting a sale." />}</div><div className="h-fit rounded-[36px] bg-white/[.03] p-4"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg">Cart</h2><span className="text-xs text-white/45">{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span></div>{cart.length ? <div className="space-y-3">{cart.map((line) => { const p = products.find((item) => item.id === line.productId); if (!p) return null; return <div key={line.productId} className="flex items-center gap-3 border-b border-white/[.05] pb-3"><div className="min-w-0 flex-1"><p className="truncate text-sm">{p.name}</p><p className="text-xs text-white/45">{money(p.sellPrice)} each</p></div><div className="flex items-center gap-2"><button aria-label={`Remove one ${p.name}`} onClick={() => setCart((current) => current.flatMap((item) => item.productId !== p.id ? [item] : item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : []))} className="grid size-7 place-items-center rounded-full bg-white/[.06]">−</button><span className="w-5 text-center text-sm">{line.quantity}</span><button aria-label={`Add one ${p.name}`} onClick={() => addToCart(p)} className="grid size-7 place-items-center rounded-full bg-white/[.06]">+</button></div><span className="w-20 text-right text-sm">{money(p.sellPrice * line.quantity)}</span></div>; })}<div className="flex justify-between pt-1 text-base font-semibold"><span>Total</span><span>{money(cartTotal)}</span></div><button onClick={finishSale} className="workspace-button workspace-button--success mt-2 w-full justify-center"><span className="workspace-button__icon"><Check size={17} /></span>Complete sale</button></div> : <p className="py-7 text-center text-sm text-white/45">Cart is empty. Select a product to add it.</p>}</div></div>}
          {page === "sold" && <div className="space-y-3">{sales.length ? sales.map((sale) => <article key={sale.id} className="rounded-[36px] bg-white/[.03] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.06] pb-3"><div><h2 className="font-medium">{sale.number}</h2><p className="text-xs text-white/45">{new Date(sale.createdAt).toLocaleString()}</p></div><div className="text-right"><p className="font-semibold">{money(sale.total)}</p><p className="text-xs text-emerald-300">Profit {money(sale.profit)}</p></div></div><div className="mt-3 space-y-2">{sale.lines.map((line, index) => <div key={`${line.productId}-${index}`} className="flex justify-between gap-3 text-sm text-white/70"><span>{line.name} <span className="text-white/40">× {line.quantity}</span></span><span>{money(line.unitPrice * line.quantity)}</span></div>)}</div></article>) : <Empty title="No completed sales" detail="Complete a sale and it will appear here." />}</div>}
        </div>
      </section>
    </div>
    {showForm && <div className="fixed inset-0 z-[100]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-primary/[.01] backdrop-blur-[30px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: "linear-gradient(rgb(187 255 0 / 15%) 1px, transparent 1px), linear-gradient(90deg, rgb(187 255 0 / 15%) 1px, transparent 1px)", backgroundSize: "3px 3px" }} />
      <div className="absolute inset-0 overflow-y-auto overscroll-contain" onMouseDown={(event) => { if (!(event.target as HTMLElement).closest('[role="dialog"]')) setShowForm(false); }}>
        <div className="flex min-h-full items-start justify-center p-4">
          <form role="dialog" aria-modal="true" aria-labelledby="product-modal-title" onSubmit={saveProduct} className="my-auto w-full max-w-[700px] shrink-0 rounded-[26px] bg-black/45 p-5 backdrop-blur-[40px] sm:rounded-[42px] sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div><h2 id="product-modal-title" className="text-[36px] font-light capitalize">Add product</h2><p className="mt-1 text-sm font-medium tracking-wide text-white/55">Enter product details and starting stock.</p></div>
              <button type="button" aria-label="Close form" onClick={() => setShowForm(false)} className="grid size-12 shrink-0 place-items-center rounded-full bg-red-400/20 text-red-400/70 transition hover:bg-red-400/30 hover:text-red-300"><X size={21} /></button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">{([ ["name", "Product name", "text"], ["sku", "SKU", "text"], ["barcode", "Barcode / QR value", "text"], ["buyPrice", "Bought price", "number"], ["sellPrice", "Selling price", "number"], ["stock", "Opening quantity", "number"] ] as const).map(([field, label, type]) => <label key={field} className={`block text-sm font-semibold text-white/75 ${field === "name" ? "sm:col-span-2" : ""}`}><span className="ms-4">{label}</span><input required={field === "name" || field === "sellPrice" || field === "stock"} type={type} min={type === "number" ? "0" : undefined} step={type === "number" && field !== "stock" ? "0.01" : undefined} value={draft[field]} onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))} className="mt-2 h-12 w-full rounded-[24px] border border-white/10 bg-black/20 px-4 text-sm font-semibold text-white outline-none focus:border-primary/55" /></label>)}</div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="workspace-button workspace-button--danger"><span className="workspace-button__icon"><X size={17} /></span>Cancel</button>
              <button className="workspace-button workspace-button--success"><span className="workspace-button__icon"><Check size={17} /></span>Save product</button>
            </div>
          </form>
        </div>
      </div>
    </div>}
    {cameraOpen && <div className="fixed inset-0 z-[110]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-primary/[.01] backdrop-blur-[30px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: "linear-gradient(rgb(187 255 0 / 15%) 1px, transparent 1px), linear-gradient(90deg, rgb(187 255 0 / 15%) 1px, transparent 1px)", backgroundSize: "3px 3px" }} />
      <div className="absolute inset-0 overflow-y-auto overscroll-contain" onMouseDown={(event) => { if (!(event.target as HTMLElement).closest('[role="dialog"]')) closeScanner(); }}>
        <div className="flex min-h-full items-start justify-center p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="scanner-modal-title" className="my-auto w-full max-w-[560px] shrink-0 rounded-[26px] bg-black/45 p-5 backdrop-blur-[40px] sm:rounded-[42px] sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-4"><h2 id="scanner-modal-title" className="text-[30px] font-light">Scan product code</h2><button onClick={closeScanner} aria-label="Close scanner" className="grid size-12 shrink-0 place-items-center rounded-full bg-red-400/20 text-red-400/70 hover:bg-red-400/30 hover:text-red-300"><X size={21} /></button></div>
            <video ref={videoRef} playsInline muted className="aspect-video w-full rounded-[24px] bg-black object-cover" />
            {cameraError && <p role="alert" className="mt-4 text-sm font-semibold text-amber-200">{cameraError}</p>}
            <p className="mt-4 text-sm font-medium leading-relaxed tracking-wide text-white/55">Point the camera at a QR code or supported barcode associated with a product.</p>
          </section>
        </div>
      </div>
    </div>}
  </main>;
}

function Metric({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "green" | "blue" }) {
  const toneClass = tone === "green" ? "bg-emerald-400/[.06] text-emerald-200" : tone === "blue" ? "bg-sky-400/[.06] text-sky-200" : "bg-white/[.025] text-white";
  return <article className={`rounded-2xl p-4 ${toneClass}`}>
    <p className="mb-6 text-sm font-semibold uppercase tracking-wide text-white">{label}</p>
    <p className="mt-2 text-2xl font-semibold">{value}</p>
  </article>;
}
function Empty({ title, detail }: { title: string; detail: string }) { return <div className="rounded-[36px] bg-white/[.03] px-5 py-12 text-center"><span className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><Boxes size={19} /></span><p className="font-semibold tracking-wide">{title}</p><p className="mx-auto mt-1 max-w-sm text-sm font-medium tracking-wide text-white/50">{detail}</p></div>; }


