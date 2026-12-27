"use client";

import { Boxes, ChartNoAxesCombined, ClipboardList, LayoutDashboard, ShoppingCart, X } from "lucide-react";
import type { StorePage } from "../types";

const navItems = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { id: "analytics", label: "Analytics", Icon: ChartNoAxesCombined },
  { id: "products", label: "Products", Icon: Boxes },
  { id: "sell", label: "Sell", Icon: ShoppingCart },
  { id: "sales", label: "Sales", Icon: ClipboardList },
] as const;

export function WorkspaceSidebar({
  activePage,
  mobileOpen,
  cartQuantity,
  onNavigate,
  onClose,
}: {
  activePage: StorePage;
  mobileOpen: boolean;
  cartQuantity: number;
  onNavigate: (page: StorePage) => void;
  onClose: () => void;
}) {
  return (
    <>
      {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col bg-white/30 px-4 py-5 shadow-xl backdrop-blur-[50px] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-xl ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-8 flex items-center justify-between px-2">
          <div>
            <p className="text-[28px] font-normal tracking-wide">Mudi
              <span className="text-slate-900">Dokan</span>
            </p>
            <p className="mt-1 text-xs font-semibold tracking-[.18em] text-slate-900">STORE WORKSPACE</p>
          </div>
          <button className="grid size-9 place-items-center rounded-full text-slate-900/55 hover:bg-white/5 lg:hidden" aria-label="Close menu" onClick={onClose}><X size={18} /></button>
        </div>
        <nav aria-label="Main navigation" className="flex-1 space-y-1">
          {navItems.map(({ id, label, Icon }) => {
            const active = activePage === id;
            return (
              <button key={id} type="button" aria-current={active ? "page" : undefined} onClick={() => onNavigate(id as StorePage)} className={`group flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-full px-1 pe-6 text-left text-sm font-semibold tracking-wide transition ${active ? "bg-black text-white" : "bg-white/40 text-slate-900 hover:bg-white/80 hover:text-slate-900"}`}>
                <span className={`grid size-10 shrink-0 place-items-center rounded-full ${active ? "bg-white/25 text-white" : "bg-white shadow-md text-slate-900 group-hover:text-slate-900"}`}><Icon size={18} strokeWidth={1.65} /></span>
                {label}
                {id === "sell" && cartQuantity > 0 && <span className="ml-auto mr-2 grid min-w-6 place-items-center rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-secondary">{cartQuantity}</span>}
              </button>
            );
          })}
        </nav>
        <div className="mt-5 rounded-[28px] bg-white/[.03] p-4 text-xs font-medium leading-5 tracking-wide text-slate-900/45"><p className="mb-1 text-sm font-semibold text-slate-900/75">Store workspace</p>Manage your products, checkout, and daily sales in one place.</div>
      </aside>
    </>
  );
}
