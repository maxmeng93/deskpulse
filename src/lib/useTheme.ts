import { useEffect } from "react";

export function useResolvedTheme(themeSetting?: "system" | "light" | "dark") {
  useEffect(() => {
    const mode = themeSetting ?? "system";
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = () => {
      const resolved =
        mode === "dark"
          ? "dark"
          : mode === "light"
            ? "light"
            : mq.matches
              ? "dark"
              : "light";
      document.documentElement.setAttribute("data-theme", resolved);
    };

    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [themeSetting]);
}
