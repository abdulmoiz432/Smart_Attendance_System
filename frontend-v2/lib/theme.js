"use client";
import { useEffect, useState } from "react";

// Reads the CSS colour variables so charts follow the light/dark theme.
export function useThemeColors() {
  const [c, setC] = useState(null);
  useEffect(() => {
    const read = () => {
      const s = getComputedStyle(document.documentElement);
      const g = (n) => `rgb(${s.getPropertyValue("--" + n).trim().split(/\s+/).join(",")})`;
      setC(Object.fromEntries(["primary", "accent", "ok", "bad", "warn", "line", "soft", "ink", "surface"].map((n) => [n, g(n)])));
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return c;
}
