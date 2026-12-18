"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Decorative, desktop-only effects that render no markup. Loading them in a
// separate chunk after the page is idle keeps them off the critical path.
const ImmersiveEffects = dynamic(
  () => import("./immersive-effects").then((m) => m.ImmersiveEffects),
  { ssr: false },
);
const ClickSparkle = dynamic(
  () => import("./immersive-effects").then((m) => m.ClickSparkle),
  { ssr: false },
);

export function DeferredEffects() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // The effects only run on wide, non-touch screens; skip the download elsewhere.
    if (window.innerWidth < 1024 || "ontouchstart" in window) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setReady(true), { timeout: 2000 } as IdleRequestOptions);
    return () => cancel(id);
  }, []);

  if (!ready) return null;
  return (
    <>
      <ImmersiveEffects />
      <ClickSparkle />
    </>
  );
}
