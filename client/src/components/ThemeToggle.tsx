"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    let isDark = false;
    try {
      const saved = localStorage.getItem("theme");
      isDark = saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    } catch {
      /* depolama kapalıysa sistem teması */
    }
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* yoksay */
    }
    setDarkMode(next);
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="btn-ghost btn-sm w-8 px-0"
      aria-label={darkMode ? "Açık temaya geç" : "Koyu temaya geç"}
    >
      {darkMode ? <Sun className="h-4 w-4" strokeWidth={1.6} /> : <Moon className="h-4 w-4" strokeWidth={1.6} />}
    </button>
  );
}
