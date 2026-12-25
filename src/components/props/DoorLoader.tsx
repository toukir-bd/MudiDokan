"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

type Stage = "loading" | "logo" | "fade" | "doors" | "done";

export default function DoorLoader() {
  const pathname = usePathname();
  const isAosRoute = pathname === "/aos" || pathname.startsWith("/aos/");
  const [stage, setStage] = useState<Stage>(isAosRoute ? "done" : "loading");
  const [active, setActive] = useState(false);
  const initialized = useRef(false);

  useLayoutEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (isAosRoute) return;

    const browserState = window as Window & { __relvoDoorLoaderPlayed?: boolean };
    const shouldShow = !browserState.__relvoDoorLoaderPlayed;
    browserState.__relvoDoorLoaderPlayed = true;
    if (shouldShow) {
      setActive(true);
    } else {
      setStage("done");
    }
  }, [isAosRoute]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let minimumTimer = 0;
    let maximumTimer = 0;
    const minimumLoaderTime = new Promise<void>((resolve) => {
      minimumTimer = window.setTimeout(resolve, 450);
    });
    const logoLoaded = new Promise<void>((resolve) => {
      const logo = new window.Image();
      logo.onload = () => resolve();
      logo.onerror = () => resolve();
      logo.src = "/img/elements/logo.webp";
      if (logo.complete) resolve();
    });
    const maximumLoaderTime = new Promise<void>((resolve) => {
      maximumTimer = window.setTimeout(resolve, 1200);
    });

    void Promise.race([Promise.all([minimumLoaderTime, logoLoaded]), maximumLoaderTime]).then(() => {
      window.clearTimeout(maximumTimer);
      if (!cancelled) setStage("logo");
    });
    return () => {
      cancelled = true;
      window.clearTimeout(minimumTimer);
      window.clearTimeout(maximumTimer);
    };
  }, [active]);

  useEffect(() => {
    if (stage === "logo") {
      const timer = window.setTimeout(() => setStage("fade"), 1500);
      return () => window.clearTimeout(timer);
    }
    if (stage === "fade") {
      const timer = window.setTimeout(() => setStage("doors"), 500);
      return () => window.clearTimeout(timer);
    }
    if (stage === "doors") {
      const timer = window.setTimeout(() => {
        setStage("done");
        setActive(false);
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [stage]);

  useEffect(() => {
    if (stage === "done" || isAosRoute) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isAosRoute, stage]);

  if (stage === "done" || isAosRoute) return null;

  return (
    <div className="fixed inset-0 z-[99999] overflow-hidden">
      {stage === "loading" && <div aria-hidden="true" className="absolute inset-0 z-40 grid place-items-center bg-[#07100d]">
        <span className="relative grid size-16 place-items-center">
          <span className="loader-spinner absolute inset-0 rounded-full border-2 border-primary/15 border-t-primary motion-reduce:animate-none" />
          <span className="size-3 rounded-full bg-primary shadow-[0_0_24px_rgba(187,255,0,0.8)]" />
        </span>
      </div>}
      {/* Left door */}
      <div
        className={[
          "door-panel absolute inset-y-0 left-0 w-1/2",
          "bg-secondary",
          stage === "doors" ? "door-left-open" : "",
        ].join(" ")}
      />

      {/* Right door */}
      <div
        className={[
          "door-panel absolute inset-y-0 right-0 w-1/2",
          "bg-secondary",
          stage === "doors" ? "door-right-open" : "",
        ].join(" ")}
      />

      {/* Logo */}
      <div
        className={[
          "absolute inset-0 z-30 flex items-center justify-center",
          "transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
          stage === "fade" || stage === "doors" ? "scale-[0.92] opacity-0" : "scale-100 opacity-100",
        ].join(" ")}
      >
        <div className="relative aspect-[48/13] w-[clamp(130px,16vw,240px)]">
          <Image
            src="/img/elements/logo.webp"
            alt="Relvo"
            fill
            sizes="(max-width: 768px) 16vw, 240px"
            priority
            className={stage === "logo" ? "door-logo object-contain" : "object-contain"}
          />
        </div>
      </div>
    </div>
  );
}
