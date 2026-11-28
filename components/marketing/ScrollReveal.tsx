"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  index?: number;
  direction?: "up" | "side";
}

export function ScrollReveal({
  children,
  className = "",
  index = 0,
  direction = "up",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      setVisible(true);
      return;
    }

    setArmed(true);
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const stateClass = armed
    ? `${visible ? "dg-reveal-visible" : "dg-reveal-pending"} dg-reveal-${direction}`
    : "";

  return (
    <div
      ref={ref}
      className={`${className} ${stateClass}`.trim()}
      style={{ "--dg-reveal-delay": `${Math.min(index, 6) * 70}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

export default ScrollReveal;
