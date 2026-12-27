"use client";

import { Menu, Search } from "lucide-react";
import type { StorePage } from "../types";

const pageTitles: Record<StorePage, string> = {
  dashboard: "Business Overview",
  analytics: "Business Analytics",
  products: "Product Inventory",
  sell: "New Sale",
  sales: "Sales History",
};

export function WorkspaceHeader({ activePage, query, onQueryChange, onOpenMenu }: {
  activePage: StorePage;
  query: string;
  onQueryChange: (value: string) => void;
  onOpenMenu: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-primary/[.04] bg-primary/5 px-4 backdrop-blur-[100px] sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-slate-700/75 lg:hidden" aria-label="Open navigation" onClick={onOpenMenu}><Menu size={19} /></button>
        <div className="min-w-0"><p className="truncate text-[18px] font-medium tracking-wide">{pageTitles[activePage]}</p><p className="hidden text-sm font-semibold tracking-[.35px] text-slate-700/60 sm:block">MudiDokan · Store workspace</p></div>
      </div>
      <label className="hidden h-12 w-[min(42vw,420px)] items-center gap-2 rounded-full bg-secondary ps-1 pe-4 text-slate-700/75 md:flex">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-slate-700"><Search size={19} strokeWidth={1.65} /></span>
        <input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search products or scan a code" className="w-full bg-transparent text-sm font-semibold tracking-[.5px] text-slate-700 outline-none placeholder:text-primary/40" />
      </label>
    </header>
  );
}
