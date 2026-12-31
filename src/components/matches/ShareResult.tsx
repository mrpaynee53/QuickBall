"use client";

import { useEffect, useRef, useState } from "react";
import type { Victory } from "./victory-video";

export function ShareResult({ result, victory }: { result: string; victory?: Victory }) {
  const job = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [clip, setClip] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => () => job.current?.abort(), []);
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip.url);
    },
    [clip],
  );

  async function prepare() {
    if (!victory || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setProgress(0);
    setClip(null);
    setFailed(false);
    try {
      const { renderVictory } = await import("./victory-video");
      const file = await renderVictory(victory, setProgress, controller.signal);
      if (!controller.signal.aborted) setClip({ file, url: URL.createObjectURL(file) });
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      job.current = null;
      if (!controller.signal.aborted) setProgress(null);
    }
  }

  // File sharing requires a fresh user gesture after encoding.
  async function send(file: File) {
    try {
      await navigator.share({ files: [file], title: "QuickBall" });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setFailed(true);
    }
  }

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
      {victory && (
        <>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            disabled={progress !== null}
            onClick={prepare}
          >
            {progress !== null
              ? `Video hazırlanıyor %${progress}`
              : clip
                ? "Yeniden hazırla"
                : "Maç sonucunu paylaş"}
          </button>
          {clip && (
            <>
              <video
                controls
                playsInline
                preload="metadata"
                src={clip.url}
                style={{ width: "100%", maxWidth: 260, marginBlock: 8 }}
              />
              {navigator.canShare?.({ files: [clip.file] }) && (
                <button type="button" className="btn btn-primary btn-small" onClick={() => send(clip.file)}>
                  Videoyu paylaş
                </button>
              )}
              <a className="btn btn-secondary btn-small" href={clip.url} download={clip.file.name}>
                MP4 indir
              </a>
            </>
          )}
          {failed && (
            <small role="alert">
              {clip
                ? "Paylaşım açılamadı. Videoyu indirebilirsin."
                : "Video hazırlanamadı. Tekrar dene veya skoru metin olarak paylaş."}
            </small>
          )}
        </>
      )}
      {(!victory || failed) && (
        <button type="button" className="btn btn-secondary btn-small" onClick={share}>
          {victory ? "Metin olarak paylaş" : "Sonucu paylaş"}
        </button>
      )}
      <div role="status">
        {status === "copied" && <small>Skor kopyalandı.</small>}
        {status === "manual" && <small style={{ userSelect: "all" }}>Elle kopyala · {result}</small>}
      </div>
    </div>
  );
}
