import type { ReactNode } from "react";
import { Boxes, Search } from "lucide-react";

export function PageIntro({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[42px] font-extralight leading-[1.2] tracking-wide sm:text-[45px]">{title}</h1>
        <p className="mt-1 max-w-5xl text-base tracking-wide text-slate-700/65 sm:text-xl">{description}</p>
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function StoreMetrics({ productCount, totalStock, salesCount }: {
  productCount: number;
  totalStock: number;
  salesCount: number;
}) {
  return (
    <div className="mb-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      <Metric label="Products" value={String(productCount)} />
      <Metric label="Units in stock" value={String(totalStock)} tone="green" />
      <Metric label="Sales recorded" value={String(salesCount)} tone="blue" />
    </div>
  );
}

function Metric({ label, value, tone = "neutral" }: {
  label: string;
  value: string;
  tone?: "neutral" | "green" | "blue";
}) {
  const toneClass = tone === "green"
    ? "bg-emerald-400/[.06] text-emerald-200"
    : tone === "blue"
      ? "bg-sky-400/[.06] text-sky-200"
      : "bg-white/[.025] text-slate-700";

  return (
    <article className={`rounded-2xl p-4 ${toneClass}`}>
      <p className="mb-6 text-sm font-semibold uppercase tracking-wide text-slate-700">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </article>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-[36px] bg-white/[.03] px-5 py-12 text-center">
      <span className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><Boxes size={19} /></span>
      <p className="font-semibold tracking-wide">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm font-medium tracking-wide text-slate-700/50">{detail}</p>
    </div>
  );
}

export function MobileSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="mb-5 flex h-11 items-center gap-2 rounded-full border border-white/[.07] bg-black/10 px-3 text-slate-700/45 md:hidden">
      <Search size={16} aria-hidden="true" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="Search products or codes" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-700/35" />
    </label>
  );
}
