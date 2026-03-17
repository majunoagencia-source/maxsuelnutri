import { useEffect } from "react";

export function useAutoDarkMode() {
  useEffect(() => {
    const enabled = localStorage.getItem("auto-dark-mode") === "true";
    if (!enabled) return;

    const check = () => {
      const hour = new Date().getHours();
      const shouldBeDark = hour >= 20 || hour < 6;
      const html = document.documentElement;

      if (shouldBeDark && !html.classList.contains("dark")) {
        html.classList.add("dark");
      } else if (!shouldBeDark && html.classList.contains("dark")) {
        html.classList.remove("dark");
      }
    };

    check();
    const interval = setInterval(check, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);
}

export function toggleDarkMode() {
  const html = document.documentElement;
  html.classList.toggle("dark");
}

export function setAutoDarkMode(enabled: boolean) {
  localStorage.setItem("auto-dark-mode", enabled ? "true" : "false");
  if (enabled) {
    const hour = new Date().getHours();
    const shouldBeDark = hour >= 20 || hour < 6;
    if (shouldBeDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }
}
