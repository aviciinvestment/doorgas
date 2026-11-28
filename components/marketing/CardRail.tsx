"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface CardRailProps {
  children: ReactNode;
  label: string;
  className?: string;
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function CardRail({ children, label, className = "" }: CardRailProps) {
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const cards = Array.from(rail.querySelectorAll<HTMLElement>("[data-stack-card]"));
    cards.forEach((card, index) => card.style.setProperty("--stack-index", String(index)));

    let frame = 0;
    const update = () => {
      if (window.innerWidth >= 1024) {
        cards.forEach((card) => {
          card.style.transform = "";
          card.style.opacity = "";
        });
        return;
      }

      frame = 0;
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const progress = clamp((window.innerHeight * 0.82 - rect.top) / (rect.height + 120));
        card.style.transform = `translateY(${(-progress * 16).toFixed(2)}px) scale(${(1 - progress * 0.035).toFixed(3)})`;
        card.style.opacity = (1 - progress * 0.28).toFixed(3);
      });
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(rail);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={className}>
      <div
        ref={railRef}
        aria-label={label}
        className="dg-focus-ring block space-y-5 sm:grid sm:grid-cols-2 sm:gap-6 sm:space-y-0 lg:grid-cols-4"
        tabIndex={0}
      >
        {children}
      </div>
    </div>
  );
}

export default CardRail;
