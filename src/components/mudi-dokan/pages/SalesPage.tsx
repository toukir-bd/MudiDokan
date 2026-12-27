import { EmptyState, MobileSearch, PageIntro, StoreMetrics } from "../shared/StoreUI";
import { formatMoney, type Sale } from "../types";

export function SalesPage({ sales, productCount, totalStock, salesCount, query, onQueryChange }: {
  sales: Sale[];
  productCount: number;
  totalStock: number;
  salesCount: number;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  return (
    <>
      <PageIntro title="Sales" description="Completed sales and the items included in each sale." />
      <StoreMetrics productCount={productCount} totalStock={totalStock} salesCount={salesCount} />
      <MobileSearch value={query} onChange={onQueryChange} />
      {sales.length ? <div className="space-y-3">
        {sales.map((sale) => <article key={sale.id} className="rounded-[36px] bg-white/[.03] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.06] pb-3">
            <div><h2 className="font-medium">{sale.number}</h2><p className="text-xs text-slate-900/45">{new Date(sale.createdAt).toLocaleString()}</p></div>
            <div className="text-right"><p className="font-semibold">{formatMoney(sale.total)}</p><p className="text-xs text-emerald-300">Profit {formatMoney(sale.profit)}</p></div>
          </div>
          <div className="mt-3 space-y-2">{sale.lines.map((line, index) => <div key={`${line.productId}-${index}`} className="flex justify-between gap-3 text-sm text-slate-900/70"><span>{line.name} <span className="text-slate-900/40">× {line.quantity}</span></span><span>{formatMoney(line.unitPrice * line.quantity)}</span></div>)}</div>
        </article>)}
      </div> : <EmptyState title="No completed sales" detail="Complete a sale and it will appear here." />}
    </>
  );
}
