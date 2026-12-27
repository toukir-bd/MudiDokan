import { type FormEvent } from "react";
import { Check, X } from "lucide-react";
import type { ProductDraft } from "../types";

export function ProductModal({ draft, onDraftChange, onClose, onSubmit }: {
  draft: ProductDraft;
  onDraftChange: (field: keyof ProductDraft, value: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const fields = [
    ["name", "Product name", "text"],
    ["sku", "SKU", "text"],
    ["barcode", "Barcode / QR value", "text"],
    ["buyPrice", "Bought price", "number"],
    ["sellPrice", "Selling price", "number"],
    ["stock", "Opening quantity", "number"],
  ] as const;

  return (
    <div className="fixed inset-0 z-[100]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-primary/[.01] backdrop-blur-[30px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: "linear-gradient(rgb(187 255 0 / 15%) 1px, transparent 1px), linear-gradient(90deg, rgb(187 255 0 / 15%) 1px, transparent 1px)", backgroundSize: "3px 3px" }} />
      <div className="absolute inset-0 overflow-y-auto overscroll-contain" onMouseDown={(event) => { if (!(event.target as HTMLElement).closest('[role="dialog"]')) onClose(); }}>
        <div className="flex min-h-full items-start justify-center p-4">
          <form role="dialog" aria-modal="true" aria-labelledby="product-modal-title" onSubmit={onSubmit} className="my-auto w-full max-w-[700px] shrink-0 rounded-[26px] bg-black/45 p-5 backdrop-blur-[40px] sm:rounded-[42px] sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div><h2 id="product-modal-title" className="text-[36px] font-light capitalize">Add product</h2><p className="mt-1 text-sm font-medium tracking-wide text-slate-900/55">Enter product details and starting stock.</p></div>
              <button type="button" aria-label="Close form" onClick={onClose} className="grid size-12 shrink-0 place-items-center rounded-full bg-red-400/20 text-red-400/70 transition hover:bg-red-400/30 hover:text-red-300"><X size={21} /></button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {fields.map(([field, label, type]) => <label key={field} className={`block text-sm font-semibold text-slate-900/75 ${field === "name" ? "sm:col-span-2" : ""}`}>
                <span className="ms-4">{label}</span>
                <input required={field === "name" || field === "sellPrice" || field === "stock"} type={type} min={type === "number" ? "0" : undefined} step={type === "number" && field !== "stock" ? "0.01" : undefined} value={draft[field]} onChange={(event) => onDraftChange(field, event.target.value)} className="mt-2 h-12 w-full rounded-[24px] border border-white/10 bg-black/20 px-4 text-sm font-semibold text-slate-900 outline-none focus:border-primary/55" />
              </label>)}
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={onClose} className="workspace-button workspace-button--danger"><span className="workspace-button__icon"><X size={17} /></span>Cancel</button>
              <button className="workspace-button workspace-button--success"><span className="workspace-button__icon"><Check size={17} /></span>Save product</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
