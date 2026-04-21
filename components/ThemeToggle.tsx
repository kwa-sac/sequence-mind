"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("sm-theme");
    const isDark = stored !== "light";
    setDark(isDark);
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
    localStorage.setItem("sm-theme", next ? "dark" : "light");
  }

  return (
    <button
      onClick={toggle}
      className="glass-sm flex items-center justify-center w-9 h-9 transition-all hover:scale-105 active:scale-95"
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      style={{ color: "var(--text-2)" }}
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
