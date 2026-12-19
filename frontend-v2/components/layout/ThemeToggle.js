"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const root = document.documentElement;
    root.classList.add("theme-anim");
    const next = !root.classList.contains("dark");
    root.classList.toggle("dark", next);
    try { localStorage.setItem("attendiq-theme", next ? "dark" : "light"); } catch {}
    setDark(next);
    setTimeout(() => root.classList.remove("theme-anim"), 450);
  };
  return (
    <button onClick={toggle} aria-label="Toggle theme" className="rounded-lg p-2 text-soft transition hover:bg-sunken hover:text-ink">
      {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}
