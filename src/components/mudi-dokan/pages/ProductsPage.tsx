import { Plus, Upload } from "lucide-react";
import { MobileSearch, PageIntro, StoreMetrics } from "../shared/StoreUI";
import { formatMoney, type Product } from "../types";

export function ProductsPage({ products, productCount, totalStock, salesCount, hasProducts, query, onQueryChange, onAddProduct, onImportCsv }: {
  products: Product[];
  productCount: number;
  totalStock: number;
  salesCount: number;
  hasProducts: boolean;
  query: string;
  onQueryChange: (query: string) => void;
  onAddProduct: () => void;
  onImportCsv: (file?: File) => void;
}) {
  return (
    <>
      <PageIntro title="Products" description="Keep prices and available quantities up to date." action={
        <>
          <label className="workspace-button workspace-button--neutral cursor-pointer"><span className="workspace-button__icon"><Upload size={17} /></span>Import CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => { onImportCsv(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
          <button type="button" onClick={onAddProduct} className="workspace-button workspace-button--primary"><span className="workspace-button__icon"><Plus size={18} /></span>Add product</button>
        </>
      } />
      <StoreMetrics productCount={productCount} totalStock={totalStock} salesCount={salesCount} />
      <MobileSearch value={query} onChange={onQueryChange} />
      <div className="overflow-x-auto rounded-[18px] bg-white/20 shadow text-sm tracking-wide backdrop-blur-[.80px]">
        <table className="w-full min-w-[720px] text-left">
          <thead className="bg-primary/6 text-[13px] font-normal uppercase tracking-[.5px] text-slate-900 backdrop-blur-[.55px]">
            <tr><th scope="col" className="px-4 py-3">Product</th><th scope="col" className="px-4 py-3">SKU / Barcode</th><th scope="col" className="px-4 py-3">Bought</th><th scope="col" className="px-4 py-3">Selling</th><th scope="col" className="px-4 py-3 text-right">Available</th></tr>
          </thead>
          <tbody className="divide-y divide-primary/5">
            {products.length ? products.map((item) => <tr key={item.id} className="font-medium tracking-wider backdrop-blur-[.55px] transition-colors hover:bg-white/1.5 [&_td]:!py-2">
              <td className="px-4 py-4"><p className="font-semibold text-slate-900">{item.name}</p><p className="mt-1 text-xs font-semibold tracking-wide text-slate-900/50">{item.barcode || "No barcode"}</p></td>
              <td className="px-4 py-4 text-slate-900/75">{item.sku || "—"}</td>
              <td className="px-4 py-4 text-slate-900/75">{formatMoney(item.buyPrice)}</td>
              <td className="px-4 py-4 text-slate-900/75">{formatMoney(item.sellPrice)}</td>
              <td className={`px-4 py-4 text-right font-semibold ${item.stock < 5 ? "text-amber-300" : "text-slate-900/85"}`}>{item.stock}</td>
            </tr>) : <tr><td colSpan={5} className="px-4 py-8 text-center text-sm font-semibold tracking-wide text-slate-900/60">{hasProducts && query.trim() ? "No products match your search." : "No products yet. Add a product or import a CSV to start tracking inventory."}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
