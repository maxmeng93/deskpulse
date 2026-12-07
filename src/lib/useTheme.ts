import { useEffect } from "react";

export function useResolvedTheme(_themeSetting?: string) {
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
  }, []);
}
