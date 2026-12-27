import type { RefObject } from "react";
import { X } from "lucide-react";

export function ScannerModal({ videoRef, error, onClose }: {
  videoRef: RefObject<HTMLVideoElement | null>;
  error: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[110]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-primary/[.01] backdrop-blur-[30px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: "linear-gradient(rgb(187 255 0 / 15%) 1px, transparent 1px), linear-gradient(90deg, rgb(187 255 0 / 15%) 1px, transparent 1px)", backgroundSize: "3px 3px" }} />
      <div className="absolute inset-0 overflow-y-auto overscroll-contain" onMouseDown={(event) => { if (!(event.target as HTMLElement).closest('[role="dialog"]')) onClose(); }}>
        <div className="flex min-h-full items-start justify-center p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="scanner-modal-title" className="my-auto w-full max-w-[560px] shrink-0 rounded-[26px] bg-black/45 p-5 backdrop-blur-[40px] sm:rounded-[42px] sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-4"><h2 id="scanner-modal-title" className="text-[30px] font-light">Scan product code</h2><button onClick={onClose} aria-label="Close scanner" className="grid size-12 shrink-0 place-items-center rounded-full bg-red-400/20 text-red-400/70 hover:bg-red-400/30 hover:text-red-300"><X size={21} /></button></div>
            <video ref={videoRef} playsInline muted className="aspect-video w-full rounded-[24px] bg-black object-cover" />
            {error && <p role="alert" className="mt-4 text-sm font-semibold text-amber-200">{error}</p>}
            <p className="mt-4 text-sm font-medium leading-relaxed tracking-wide text-slate-700/55">Point the camera at a QR code or supported barcode associated with a product.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
