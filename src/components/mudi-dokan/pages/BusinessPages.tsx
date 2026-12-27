import { ArrowRight, BadgeAlert, Boxes, ChartNoAxesCombined, CircleDollarSign, ShoppingBag, TrendingUp } from "lucide-react";
import { useState, type ReactNode } from "react";
import { formatMoney, type Product, type Sale } from "../types";

type RangeDays = 7 | 30 | 90;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function getPeriodSales(sales: Sale[], days: number) {
  const today = startOfDay(new Date());
  const start = today - (days - 1) * 86400000;
  return sales.filter((sale) => {
    const time = new Date(sale.createdAt).getTime();
    return Number.isFinite(time) && startOfDay(new Date(time)) >= start && startOfDay(new Date(time)) <= today;
  });
}

function getPreviousPeriodSales(sales: Sale[], days: number) {
  const today = startOfDay(new Date());
  const end = today - days * 86400000;
  const start = end - (days - 1) * 86400000;
  return sales.filter((sale) => {
    const time = new Date(sale.createdAt).getTime();
    if (!Number.isFinite(time)) return false;
    const day = startOfDay(new Date(time));
    return day >= start && day <= end;
  });
}

function summarize(sales: Sale[]) {
  return sales.reduce((result, sale) => ({
    revenue: result.revenue + sale.total,
    profit: result.profit + sale.profit,
    orders: result.orders + 1,
    units: result.units + sale.lines.reduce((sum, line) => sum + line.quantity, 0),
  }), { revenue: 0, profit: 0, orders: 0, units: 0 });
}

function dailyTotals(sales: Sale[], days: number) {
  const today = new Date();
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - index));
    const key = startOfDay(date);
    const total = sales.reduce((sum, sale) => startOfDay(new Date(sale.createdAt)) === key ? sum + sale.total : sum, 0);
    return { date, total };
  });
}

function topProducts(sales: Sale[]) {
  const totals = new Map<string, { name: string; quantity: number; revenue: number }>();
  sales.forEach((sale) => sale.lines.forEach((line) => {
    const current = totals.get(line.productId) ?? { name: line.name, quantity: 0, revenue: 0 };
    current.quantity += line.quantity;
    current.revenue += line.quantity * line.unitPrice;
    totals.set(line.productId, current);
  }));
  return [...totals.values()].sort((a, b) => b.revenue - a.revenue);
}

function Panel({ title, detail, children, action }: { title: string; detail?: string; children: ReactNode; action?: ReactNode }) {
  return <section className="rounded-[28px] bg-white/[.025] p-5 backdrop-blur-[50px] sm:p-6">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-lg font-semibold">{title}</h2>{detail && <p className="mt-1 text-sm text-slate-700/45">{detail}</p>}</div>{action}</div>
    {children}
  </section>;
}

function MetricCard({ title, value, note, Icon, tone }: { title: string; value: string; note: string; Icon: typeof ShoppingBag; tone: "lime" | "blue" | "green" | "purple" }) {
  const tones = {
    lime: "bg-primary/[.09] text-primary",
    blue: "bg-sky-400/[.10] text-sky-300",
    green: "bg-emerald-400/[.10] text-emerald-300",
    purple: "bg-violet-400/[.10] text-violet-300",
  };
  return <article className="rounded-[24px] bg-white/[.025] p-5 backdrop-blur-[50px]">
    <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-slate-700/55">{title}</p><span className={`grid size-10 place-items-center rounded-2xl ${tones[tone]}`}><Icon size={19} /></span></div>
    <p className="mt-5 text-2xl font-semibold tracking-tight sm:text-[28px]">{value}</p>
    <p className="mt-1 text-xs text-slate-700/40">{note}</p>
  </article>;
}

function SalesChart({ sales, days, compact = false }: { sales: Sale[]; days: number; compact?: boolean }) {
  const data = dailyTotals(sales, days);
  const max = Math.max(...data.map((item) => item.total), 1);
  const labelsEvery = days <= 7 ? 1 : days <= 30 ? 5 : 15;
  return <div>
    <div className={`flex items-end gap-1.5 ${compact ? "h-36" : "h-56"}`} role="img" aria-label={`Daily sales revenue for the last ${days} days`}>
      {data.map((item, index) => <div key={item.date.toISOString()} className="group relative flex h-full min-w-0 flex-1 items-end" title={`${item.date.toLocaleDateString()}: ${formatMoney(item.total)}`}>
        <div className={`w-full rounded-t-md transition-colors ${item.total ? "bg-primary/70 group-hover:bg-primary" : "bg-white/[.055]"}`} style={{ height: `${Math.max(item.total ? (item.total / max) * 100 : 3, 3)}%` }} />
        {!compact && index % labelsEvery === 0 && <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] text-slate-700/40">{item.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}
      </div>)}
    </div>
    {!compact && <div className="mt-8 flex justify-between text-xs text-slate-700/40"><span>{days} day view</span><span>Revenue per day · BDT</span></div>}
  </div>;
}

function TopProducts({ sales }: { sales: Sale[] }) {
  const products = topProducts(sales).slice(0, 5);
  if (!products.length) return <p className="py-8 text-center text-sm text-slate-700/40">Product performance will appear after your first sale.</p>;
  const max = products[0].revenue || 1;
  return <div className="space-y-5">{products.map((product, index) => <div key={product.name}>
    <div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="min-w-0 truncate text-slate-700/80"><span className="mr-2 text-xs text-slate-700/35">0{index + 1}</span>{product.name}</span><span className="shrink-0 font-medium">{formatMoney(product.revenue)}</span></div>
    <div className="h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-primary/75" style={{ width: `${Math.max((product.revenue / max) * 100, 2)}%` }} /></div>
    <p className="mt-1 text-xs text-slate-700/35">{product.quantity} units sold</p>
  </div>)}</div>;
}

function LowStock({ products, onOpenProducts }: { products: Product[]; onOpenProducts?: () => void }) {
  const low = products.filter((product) => product.stock <= 5).sort((a, b) => a.stock - b.stock).slice(0, 5);
  return <Panel title="Stock to watch" detail="Products with 5 units or fewer" action={onOpenProducts && <button onClick={onOpenProducts} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-slate-700">All products <ArrowRight size={14} /></button>}>
    {low.length ? <div className="divide-y divide-white/[.06]">{low.map((product) => <div key={product.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-400/[.09] text-amber-300"><BadgeAlert size={17} /></span><div className="min-w-0"><p className="truncate text-sm font-medium">{product.name}</p><p className="text-xs text-slate-700/40">{product.sku || "No SKU"}</p></div></div><span className={`shrink-0 text-sm font-semibold ${product.stock === 0 ? "text-rose-300" : "text-amber-200"}`}>{product.stock === 0 ? "Out of stock" : `${product.stock} left`}</span></div>)}</div> : <p className="py-5 text-sm text-slate-700/45">No low-stock products right now. Nice work keeping shelves stocked.</p>}
  </Panel>;
}

function RecentSales({ sales, onOpenSales }: { sales: Sale[]; onOpenSales: () => void }) {
  return <Panel title="Recent sales" detail="Your latest completed orders" action={<button onClick={onOpenSales} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-slate-700">View sales <ArrowRight size={14} /></button>}>
    {sales.length ? <div className="divide-y divide-white/[.06]">{sales.slice(0, 5).map((sale) => <div key={sale.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><div><p className="text-sm font-medium">{sale.number}</p><p className="mt-1 text-xs text-slate-700/40">{new Date(sale.createdAt).toLocaleString()}</p></div><div className="text-right"><p className="text-sm font-semibold">{formatMoney(sale.total)}</p><p className="mt-1 text-xs text-emerald-300/75">Profit {formatMoney(sale.profit)}</p></div></div>)}</div> : <p className="py-5 text-sm text-slate-700/45">No orders yet. Start a sale to see your activity here.</p>}
  </Panel>;
}

export function DashboardPage({ products, sales, onNavigate }: { products: Product[]; sales: Sale[]; onNavigate: (page: "analytics" | "products" | "sales" | "sell") => void }) {
  const period = getPeriodSales(sales, 7);
  const totals = summarize(period);
  const previous = summarize(getPreviousPeriodSales(sales, 7));
  const revenueChange = previous.revenue ? ((totals.revenue - previous.revenue) / previous.revenue) * 100 : null;
  const lowCount = products.filter((product) => product.stock <= 5).length;
  return <>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-1 text-sm font-medium text-primary">STORE OVERVIEW</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Good business starts here.</h1><p className="mt-2 text-sm text-slate-700/50">A clear view of your store, stock, and recent sales.</p></div><button onClick={() => onNavigate("sell")} className="workspace-button workspace-button--primary"><span className="workspace-button__icon"><ShoppingBag size={17} /></span>Start a sale</button></div>
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard title="Revenue · 7 days" value={formatMoney(totals.revenue)} note={revenueChange === null ? "Your first week of activity" : `${revenueChange >= 0 ? "↑" : "↓"} ${Math.abs(revenueChange).toFixed(1)}% vs previous 7 days`} Icon={CircleDollarSign} tone="lime" />
      <MetricCard title="Gross profit · 7 days" value={formatMoney(totals.profit)} note="Sales less recorded product costs" Icon={TrendingUp} tone="green" />
      <MetricCard title="Orders · 7 days" value={String(totals.orders)} note={`${totals.units} units sold this week`} Icon={ShoppingBag} tone="blue" />
      <MetricCard title="Needs restocking" value={String(lowCount)} note={lowCount ? "Products at 5 units or below" : "All products above 5 units"} Icon={Boxes} tone="purple" />
    </div>
    <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
      <Panel title="Sales this week" detail="Daily revenue from completed sales" action={<button onClick={() => onNavigate("analytics")} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-slate-700">Explore analytics <ArrowRight size={14} /></button>}><SalesChart sales={period} days={7} compact /></Panel>
      <Panel title="Best sellers" detail="Ranked by sales revenue"><TopProducts sales={period} /></Panel>
      <LowStock products={products} onOpenProducts={() => onNavigate("products")} />
      <RecentSales sales={sales} onOpenSales={() => onNavigate("sales")} />
    </div>
  </>;
}

export function AnalyticsPage({ products, sales }: { products: Product[]; sales: Sale[] }) {
  const [days, setDays] = useState<RangeDays>(30);
  const period = getPeriodSales(sales, days);
  const totals = summarize(period);
  const currentStockValue = products.reduce((sum, product) => sum + product.stock * product.buyPrice, 0);
  const margin = totals.revenue ? (totals.profit / totals.revenue) * 100 : 0;
  return <>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-1 text-sm font-medium text-primary">MAKE INFORMED DECISIONS</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Analytics</h1><p className="mt-2 text-sm text-slate-700/50">Understand sales performance and where your stock investment sits.</p></div><div aria-label="Analytics date range" className="flex rounded-full border border-white/[.07] bg-white/[.025] p-1">{([7, 30, 90] as const).map((value) => <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${days === value ? "bg-primary text-secondary" : "text-slate-700/55 hover:text-slate-700"}`}>{value} days</button>)}</div></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard title="Sales revenue" value={formatMoney(totals.revenue)} note={`Last ${days} days`} Icon={CircleDollarSign} tone="lime" />
      <MetricCard title="Gross profit" value={formatMoney(totals.profit)} note={`${margin.toFixed(1)}% gross margin`} Icon={TrendingUp} tone="green" />
      <MetricCard title="Orders completed" value={String(totals.orders)} note={`${totals.units} units sold`} Icon={ShoppingBag} tone="blue" />
      <MetricCard title="Stock cost value" value={formatMoney(currentStockValue)} note={`${products.length} products in catalog`} Icon={Boxes} tone="purple" />
    </div>
    <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
      <Panel title="Revenue trend" detail={`Daily sales revenue over the last ${days} days`}><SalesChart sales={period} days={days} /></Panel>
      <Panel title="Product performance" detail="Top products by sales revenue"><TopProducts sales={period} /></Panel>
      <Panel title="Business snapshot" detail="Useful measures from the selected period">
        <div className="space-y-4">{[
          { label: "Average order value", value: formatMoney(totals.orders ? totals.revenue / totals.orders : 0), Icon: ShoppingBag },
          { label: "Units per order", value: totals.orders ? (totals.units / totals.orders).toFixed(1) : "0.0", Icon: Boxes },
          { label: "Gross margin", value: `${margin.toFixed(1)}%`, Icon: ChartNoAxesCombined },
        ].map(({ label, value, Icon }) => <div key={label} className="flex items-center justify-between border-b border-white/[.06] pb-4 last:border-0 last:pb-0"><span className="flex items-center gap-2 text-sm text-slate-700/55"><Icon size={16} />{label}</span><span className="font-semibold">{value}</span></div>)}</div>
      </Panel>
      <LowStock products={products} />
    </div>
    {!sales.length && <p className="mt-4 rounded-2xl bg-sky-300/[.04] p-4 text-sm text-sky-100/70 backdrop-blur-[50px]">Analytics will build as you complete sales. Product and current stock value already reflect your inventory.</p>}
  </>;
}
