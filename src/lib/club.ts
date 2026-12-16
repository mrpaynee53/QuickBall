// Club name and logo rules. Pure, used by both the server and the form.
/** Preset crests: two colors and a 24x24 symbol path. */
export const CRESTS: Record<string, { name: string; bg: string; fg: string; d: string }> = {
  kartal: { name: "Kartal", bg: "#111318", fg: "#f5f6f8", d: "M2 7l7 2 3-3 3 1-1 2 8-2-4 6-4 1 2 6-4-3-4 3 2-6-4-1z" },
  aslan: { name: "Aslan", bg: "#8a1c1c", fg: "#ffd35a", d: "M12 2l3 3 4 0 0 4 3 3-3 3 0 4-4 0-3 3-3-3-4 0 0-4-3-3 3-3 0-4 4 0zM8 10l2 6 2 2 2-2 2-6-4 2z" },
  kurt: { name: "Kurt", bg: "#24415f", fg: "#e8eef5", d: "M4 3l5 5h6l5-5-1 10-7 9-7-9zM8 12l3 2-1-3zM16 12l-3 2 1-3z" },
  boga: { name: "Boğa", bg: "#14532d", fg: "#fef3c7", d: "M2 4c1 5 4 6 7 5h6c3 1 6 0 7-5 1 7-2 10-6 10l-2 8h-4l-2-8c-4 0-7-3-6-10z" },
  yildiz: { name: "Yıldız", bg: "#1e2a78", fg: "#ffd700", d: "M12 2l3 7h7l-6 5 2 8-6-5-6 5 2-8-6-5h7z" },
  simsek: { name: "Şimşek", bg: "#f2c200", fg: "#17130a", d: "M14 2L4 14h7l-1 8 10-13h-7z" },
  alev: { name: "Alev", bg: "#1b1b1f", fg: "#ff6a2b", d: "M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-3-1-6 2-10z" },
  tac: { name: "Taç", bg: "#4c1d73", fg: "#f5d061", d: "M3 6l5 5 4-8 4 8 5-5-2 13H5zM5 20h14v2H5z" },
  dag: { name: "Dağ", bg: "#0f766e", fg: "#ffffff", d: "M2 20L9 6l4 7 2-3 7 10z" },
  dalga: { name: "Dalga", bg: "#0369a1", fg: "#e0f2fe", d: "M2 9q5-5 10 0t10 0v4q-5 5-10 0T2 13zM2 16q5-5 10 0t10 0v4q-5 5-10 0T2 20z" },
  hilal: { name: "Ay yıldız", bg: "#c4121f", fg: "#ffffff", d: "M11 4a8 8 0 100 16 9 9 0 010-16zM17 8l1 3h3l-2.500 2 1 3-2.5-2-2.500 2 1-3-2.500-2h3z" },
  kale: { name: "Kale", bg: "#374151", fg: "#fbbf24", d: "M4 3h3v3h3V3h4v3h3V3h3v7l-2 2v9h-4v-5h-4v5H6v-9l-2-2z" },
};

export const MAX_LOGO_LENGTH = 200_000;

export function clubKey(name: string): string {
  return name.toLocaleLowerCase("tr-TR");
}

export function parseClub(name: unknown, logo: unknown): { ok: true; name: string; logo: string } | { ok: false; error: string } {
  const n = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  if (n.length < 3 || n.length > 24 || /[\u0000-\u001f\u007f<>]/.test(n)) return { ok: false, error: "Takım adı 3-24 karakter olmalı." };
  if (typeof logo !== "string") return { ok: false, error: "Bir logo seç." };
  const preset = logo.startsWith("preset:") && Object.hasOwn(CRESTS, logo.slice(7));
  const upload = logo.length <= MAX_LOGO_LENGTH && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(logo);
  if (!preset && !upload) return { ok: false, error: "Logo geçersiz ya da çok büyük." };
  return { ok: true, name: n, logo };
}
