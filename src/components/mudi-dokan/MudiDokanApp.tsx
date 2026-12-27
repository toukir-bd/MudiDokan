"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { ProductsPage } from "./pages/ProductsPage";
import { SalesPage } from "./pages/SalesPage";
import { SellPage } from "./pages/SellPage";
import { AnalyticsPage, DashboardPage } from "./pages/BusinessPages";
import { ProductModal } from "./modals/ProductModal";
import { ScannerModal } from "./modals/ScannerModal";
import { WorkspaceHeader } from "./shared/WorkspaceHeader";
import { WorkspaceSidebar } from "./shared/WorkspaceSidebar";
import { emptyProductDraft, type Product, type ProductDraft, type Sale, type SaleLine, type StorePage } from "./types";

const STORAGE_KEY = "mudi-dokan-local-v1";

export default function MudiDokanApp() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [page, setPage] = useState<StorePage>("dashboard");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<{ productId: string; quantity: number }[]>([]);
  const [showProductModal, setShowProductModal] = useState(false);
  const [notice, setNotice] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(emptyProductDraft);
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
      } catch {
        setNotice("Could not read the saved browser data.");
      } finally {
        setStorageLoaded(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (storageLoaded) localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, sales }));
  }, [products, sales, storageLoaded]);

  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), []);

  const filteredProducts = useMemo(() => {
    const search = query.trim().toLowerCase();
    return products.filter((product) => `${product.name} ${product.sku} ${product.barcode}`.toLowerCase().includes(search));
  }, [products, query]);
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
  const cartTotal = cart.reduce((sum, line) => sum + (products.find((product) => product.id === line.productId)?.sellPrice ?? 0) * line.quantity, 0);
  const cartQuantity = cart.reduce((sum, line) => sum + line.quantity, 0);

  function addToCart(product: Product) {
    if (product.stock < 1) {
      setNotice(`${product.name} is out of stock.`);
      return;
    }
    setCart((current) => {
      const line = current.find((item) => item.productId === product.id);
      if (line && line.quantity >= product.stock) {
        setNotice(`Only ${product.stock} available.`);
        return current;
      }
      return line
        ? current.map((item) => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { productId: product.id, quantity: 1 }];
    });
    setNotice(`${product.name} added to cart.`);
  }

  function addByCode(code: string) {
    const product = products.find((item) => item.barcode === code || item.sku.toLowerCase() === code.toLowerCase());
    if (!product) {
      setNotice(`No product found for “${code}”.`);
      return;
    }
    addToCart(product);
    setQuery("");
  }

  function changeCartQuantity(productId: string, delta: number) {
    if (delta > 0) {
      const product = products.find((item) => item.id === productId);
      if (product) addToCart(product);
      return;
    }
    setCart((current) => current.flatMap((line) => {
      if (line.productId !== productId) return [line];
      return line.quantity > 1 ? [{ ...line, quantity: line.quantity - 1 }] : [];
    }));
  }

  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const product: Product = {
      id: crypto.randomUUID(),
      name: draft.name.trim(),
      sku: draft.sku.trim(),
      barcode: draft.barcode.trim(),
      buyPrice: Number(draft.buyPrice),
      sellPrice: Number(draft.sellPrice),
      stock: Math.max(0, Math.floor(Number(draft.stock))),
    };
    if (!product.name || product.sellPrice < 0 || product.buyPrice < 0) return;
    if (product.sku && products.some((item) => item.sku.toLowerCase() === product.sku.toLowerCase())) {
      setNotice("That SKU is already in use.");
      return;
    }
    setProducts((current) => [product, ...current]);
    setDraft(emptyProductDraft);
    setShowProductModal(false);
    setNotice("Product saved.");
  }

  function importCsv(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = String(reader.result ?? "").split(/\r?\n/).filter(Boolean);
      const columns = (rows.shift() ?? "").split(",").map((value) => value.trim().toLowerCase());
      const index = (name: string, fallback: number) => {
        const found = columns.indexOf(name);
        return found < 0 ? fallback : found;
      };
      const parsed = rows.map((row) => {
        const values = row.match(/(?:"([^"]*(?:""[^"]*)*)"|([^,]*))(?:,|$)/g)?.map((value) => value.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim()) ?? row.split(",").map((value) => value.trim());
        const at = (name: string, fallback: number) => values[index(name, fallback)] ?? "";
        return {
          id: crypto.randomUUID(),
          name: at("name", 0),
          sku: at("sku", 1),
          barcode: at("barcode", 2),
          buyPrice: Number(at("buyprice", 3) || at("buy price", 3)) || 0,
          sellPrice: Number(at("sellprice", 4) || at("sell price", 4)) || 0,
          stock: Math.max(0, Math.floor(Number(at("stock", 5) || at("quantity", 5)) || 0)),
        };
      }).filter((product) => product.name);
      const incomingSkus = new Set(parsed.map((product) => product.sku.toLowerCase()).filter(Boolean));
      const clean = parsed.filter((product) => !product.sku || products.every((item) => item.sku.toLowerCase() !== product.sku.toLowerCase()));
      setProducts((current) => [...clean, ...current]);
      setNotice(`Imported ${clean.length} product${clean.length === 1 ? "" : "s"}${incomingSkus.size > clean.length ? `; skipped ${incomingSkus.size - clean.length} duplicate SKU(s)` : ""}.`);
    };
    reader.readAsText(file);
  }

  async function openScanner() {
    setCameraError("");
    setCameraOpen(true);
    try {
      const detectorHost = window as Window & { BarcodeDetector?: new (options?: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> } };
      if (!detectorHost.BarcodeDetector) throw new Error("This browser does not support camera scanning. Enter the product code manually.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const detector = new detectorHost.BarcodeDetector({ formats: ["qr_code", "ean_13", "ean_8", "code_128", "upc_a"] });
      const scan = async () => {
        if (!streamRef.current) return;
        const video = videoRef.current;
        if (video?.readyState === HTMLMediaElement.HAVE_ENOUGH_DATA) {
          const result = await detector.detect(video);
          if (result[0]?.rawValue) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
            setCameraOpen(false);
            addByCode(result[0].rawValue);
            return;
          }
        }
        window.setTimeout(() => void scan(), 220);
      };
      void scan();
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : "Camera unavailable.");
    }
  }

  function closeScanner() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  function finishSale() {
    if (!cart.length) return;
    if (cart.some((line) => line.quantity > (products.find((product) => product.id === line.productId)?.stock ?? 0))) {
      setNotice("Stock changed. Review the cart before checkout.");
      return;
    }
    const lines: SaleLine[] = cart.map((line) => {
      const product = products.find((item) => item.id === line.productId)!;
      return { productId: product.id, name: product.name, sku: product.sku, quantity: line.quantity, unitPrice: product.sellPrice, unitCost: product.buyPrice };
    });
    const sale: Sale = {
      id: crypto.randomUUID(),
      number: `MD-${new Date().getFullYear()}-${String(sales.length + 1).padStart(4, "0")}`,
      createdAt: new Date().toISOString(),
      lines,
      total: lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0),
      profit: lines.reduce((sum, line) => sum + line.quantity * (line.unitPrice - line.unitCost), 0),
    };
    setProducts((current) => current.map((product) => {
      const line = cart.find((item) => item.productId === product.id);
      return line ? { ...product, stock: product.stock - line.quantity } : product;
    }));
    setSales((current) => [sale, ...current]);
    setCart([]);
    setPage("sales");
    setNotice(`${sale.number} completed.`);
  }

  const pageTitle: Record<StorePage, string> = { dashboard: "Business Overview", analytics: "Business Analytics", products: "Product Inventory", sell: "New Sale", sales: "Sales History" };

  return (
    <main className="relative min-h-screen overflow-x-clip bg-secondary text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(rgb(187 255 0 / 7%) 1px, transparent 1px), linear-gradient(90deg, rgb(187 255 0 / 7%) 1px, transparent 1px)", backgroundSize: "3px 3px" }} />
      <div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-0 h-[300px] w-[800px] rounded-full bg-primary/5 blur-[140px]" />
      <div aria-hidden="true" className="pointer-events-none fixed bottom-0 right-0 z-0 h-[300px] w-[800px] rounded-full bg-primary/5 blur-[140px]" />
      <div className="relative flex min-h-screen">
        <WorkspaceSidebar activePage={page} mobileOpen={mobileNavOpen} cartQuantity={cartQuantity} onNavigate={(nextPage) => { setPage(nextPage); setQuery(""); setMobileNavOpen(false); }} onClose={() => setMobileNavOpen(false)} />
        <section className="relative min-w-0 flex-1">
          <WorkspaceHeader activePage={page} query={query} onQueryChange={setQuery} onOpenMenu={() => setMobileNavOpen(true)} />
          <div className="relative mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:pb-20 lg:pt-12">
            {notice && <div role="status" className="mb-5 flex items-center justify-between rounded-xl border border-primary/15 bg-primary/[.06] px-4 py-3 text-sm text-white/80"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss" className="ml-4 text-white/50"><X size={16} /></button></div>}
            {page === "dashboard" && <DashboardPage products={products} sales={sales} onNavigate={setPage} />}
            {page === "analytics" && <AnalyticsPage products={products} sales={sales} />}
            {page === "products" && <ProductsPage products={filteredProducts} productCount={products.length} totalStock={totalStock} salesCount={sales.length} hasProducts={products.length > 0} query={query} onQueryChange={setQuery} onAddProduct={() => setShowProductModal(true)} onImportCsv={importCsv} />}
            {page === "sell" && <SellPage products={products} filteredProducts={filteredProducts} cart={cart} query={query} cartTotal={cartTotal} productCount={products.length} totalStock={totalStock} salesCount={sales.length} onQueryChange={setQuery} onAddByCode={addByCode} onAddToCart={addToCart} onChangeQuantity={changeCartQuantity} onCompleteSale={finishSale} onOpenScanner={() => void openScanner()} />}
            {page === "sales" && <SalesPage sales={sales} productCount={products.length} totalStock={totalStock} salesCount={sales.length} query={query} onQueryChange={setQuery} />}
          </div>
        </section>
      </div>
      {showProductModal && <ProductModal draft={draft} onDraftChange={(field, value) => setDraft((current) => ({ ...current, [field]: value }))} onClose={() => setShowProductModal(false)} onSubmit={saveProduct} />}
      {cameraOpen && <ScannerModal videoRef={videoRef} error={cameraError} onClose={closeScanner} />}
      <span className="sr-only">{pageTitle[page]}</span>
    </main>
  );
}
