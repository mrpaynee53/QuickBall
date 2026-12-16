"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { CRESTS } from "@/lib/club";
import { postJson } from "@/lib/post-json";
import { ClubBadge } from "./ClubBadge";

/** Fits the whole picture (nothing cut off) into a small square in the browser, so only a few KB are sent. */
async function toSquare(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = 192 / Math.max(image.width, image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  canvas.getContext("2d")!.drawImage(image, (192 - width) / 2, (192 - height) / 2, width, height);
  // Both formats keep the empty margins transparent.
  const webp = canvas.toDataURL("image/webp", 0.85);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png");
}

export function ClubForm({ initialName = "", initialLogo = null, submitLabel, next }: { initialName?: string; initialLogo?: string | null; submitLabel: string; next?: string }) {
  const router = useRouter();
  const [logo, setLogo] = useState(initialLogo ?? "preset:kartal");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setLogo(await toSquare(file));
      setMessage(null);
    } catch {
      setMessage({ ok: false, text: "Bu resim açılamadı. PNG ya da JPG dene." });
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const name = String(new FormData(e.currentTarget).get("clubName") ?? "");
    const res = await postJson<unknown>("/api/club", { name, logo });
    setBusy(false);
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    if (next) router.replace(next);
    else setMessage({ ok: true, text: "Kulüp kaydedildi." });
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {message ? <div className={message.ok ? "form-success" : "form-error"} role="status">{message.text}</div> : null}
      <Field id="clubName" label="Takım adı" defaultValue={initialName} maxLength={24} hint="3-24 karakter." required />
      <div className="crest-grid" role="group" aria-label="Hazır logolar">
        {Object.entries(CRESTS).map(([id, c]) => (
          <button key={id} type="button" className="crest-option" aria-label={c.name} aria-pressed={logo === `preset:${id}`} onClick={() => setLogo(`preset:${id}`)}>
            <ClubBadge logo={`preset:${id}`} />
          </button>
        ))}
      </div>
      <label className="crest-upload">
        {logo.startsWith("data:") ? <ClubBadge logo={logo} /> : null}
        <span>Kendi resmini yükle</span>
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} />
      </label>
      <Button variant="primary" type="submit" disabled={busy}>
        {busy ? "Kaydediliyor…" : submitLabel}
      </Button>
    </form>
  );
}
