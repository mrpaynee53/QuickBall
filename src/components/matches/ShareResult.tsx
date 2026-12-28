"use client";

import { useState } from "react";

export function ShareResult({ result }: { result: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  async function share() {
    setStatus("idle");
    if (navigator.share) {
      try {
        await navigator.share({ title: "QuickBall", text: result });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(result);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  return (
    <div>
      <button type="button" className="btn btn-secondary btn-small" onClick={share}>
        Sonucu paylaş
      </button>
      <div role="status">
        {status === "copied" && <small>Skor kopyalandı.</small>}
        {status === "manual" && <small style={{ userSelect: "all" }}>Elle kopyala · {result}</small>}
      </div>
    </div>
  );
}
