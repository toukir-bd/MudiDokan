import { Barcode, Check, Plus } from "lucide-react";
import { EmptyState, MobileSearch, PageIntro, StoreMetrics } from "../shared/StoreUI";
import { formatMoney, type CartLine, type Product } from "../types";

export function SellPage({ products, filteredProducts, cart, query, cartTotal, productCount, totalStock, salesCount, onQueryChange, onAddByCode, onAddToCart, onChangeQuantity, onCompleteSale, onOpenScanner }: {
  products: Product[];
  filteredProducts: Product[];
  cart: CartLine[];
  query: string;
  cartTotal: number;
  productCount: number;
  totalStock: number;
  salesCount: number;
  onQueryChange: (query: string) => void;
  onAddByCode: (code: string) => void;
  onAddToCart: (product: Product) => void;
  onChangeQuantity: (productId: string, delta: number) => void;
  onCompleteSale: () => void;
  onOpenScanner: () => void;
}) {
  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <>
      <PageIntro title="Sell products" description="Scan a product or find it by name or code." action={
        <button type="button" onClick={onOpenScanner} className="workspace-button workspace-button--info"><span className="workspace-button__icon"><Barcode size={18} /></span>Scan code</button>
      } />
      <StoreMetrics productCount={productCount} totalStock={totalStock} salesCount={salesCount} />
      <MobileSearch value={query} onChange={onQueryChange} />
      <div className="grid gap-5 xl:grid-cols-[1fr_390px]">
        <div className="min-w-0">
          <div className="mb-3 flex gap-2">
            <input value={query} onChange={(event) => onQueryChange(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && query.trim()) onAddByCode(query.trim()); }} placeholder="Enter product name, SKU, or scanned code" className="h-12 min-w-0 flex-1 rounded-[18px] border border-white/10 bg-black/15 px-4 text-sm outline-none focus:border-primary/35" />
            <button type="button" onClick={() => query.trim() && onAddByCode(query.trim())} className="workspace-button workspace-button--info"><span className="workspace-button__icon"><Barcode size={17} /></span>Add code</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredProducts.map((product) => <button key={product.id} type="button" onClick={() => onAddToCart(product)} disabled={!product.stock} className="rounded-[36px] bg-white/[.03] p-4 text-left transition hover:border-primary/25 disabled:opacity-40">
              <span className="flex justify-between gap-2"><span className="font-medium">{product.name}</span><Plus size={17} className="shrink-0 text-primary" /></span>
              <span className="mt-3 flex justify-between text-sm text-slate-900/55"><span>{formatMoney(product.sellPrice)}</span><span>{product.stock} available</span></span>
            </button>)}
          </div>
          {!filteredProducts.length && <div className="mt-3"><EmptyState title="No matching products" detail="Add products to inventory before starting a sale." /></div>}
        </div>
        <section aria-labelledby="cart-title" className="h-fit rounded-[36px] bg-white/[.03] p-4">
          <div className="mb-4 flex items-center justify-between"><h2 id="cart-title" className="text-lg">Cart</h2><span className="text-xs text-slate-900/45">{itemCount} items</span></div>
          {cart.length ? <div className="space-y-3">
            {cart.map((line) => {
              const product = products.find((item) => item.id === line.productId);
              if (!product) return null;
              return <div key={line.productId} className="flex items-center gap-3 border-b border-white/[.05] pb-3">
                <div className="min-w-0 flex-1"><p className="truncate text-sm">{product.name}</p><p className="text-xs text-slate-900/45">{formatMoney(product.sellPrice)} each</p></div>
                <div className="flex items-center gap-2"><button type="button" aria-label={`Remove one ${product.name}`} onClick={() => onChangeQuantity(product.id, -1)} className="grid size-7 place-items-center rounded-full bg-white/[.06]">−</button><span className="w-5 text-center text-sm">{line.quantity}</span><button type="button" aria-label={`Add one ${product.name}`} onClick={() => onChangeQuantity(product.id, 1)} className="grid size-7 place-items-center rounded-full bg-white/[.06]">+</button></div>
                <span className="w-20 text-right text-sm">{formatMoney(product.sellPrice * line.quantity)}</span>
              </div>;
            })}
            <div className="flex justify-between pt-1 text-base font-semibold"><span>Total</span><span>{formatMoney(cartTotal)}</span></div>
            <button type="button" onClick={onCompleteSale} className="workspace-button workspace-button--success mt-2 w-full justify-center"><span className="workspace-button__icon"><Check size={17} /></span>Complete sale</button>
          </div> : <p className="py-7 text-center text-sm text-slate-900/45">Cart is empty. Select a product to add it.</p>}
        </section>
      </div>
    </>
  );
}
