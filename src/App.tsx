import React, { useEffect, useState } from "react";
import { DashboardApp } from "./windows/Dashboard/DashboardApp";
import { HudApp } from "./windows/HudPopup/HudApp";
import { BreakOverlayApp } from "./windows/Overlay/BreakOverlayApp";

function resolveRoute(): "hud" | "overlay" | "dashboard" {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (hash.startsWith("hud")) return "hud";
  if (hash.startsWith("overlay")) return "overlay";
  return "dashboard";
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<"hud" | "overlay" | "dashboard">(
    resolveRoute
  );

  useEffect(() => {
    const onHash = () => setRoute(resolveRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (route === "hud") return <HudApp />;
  if (route === "overlay") return <BreakOverlayApp />;
  return <DashboardApp />;
};
