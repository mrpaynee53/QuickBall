// Small helper for the client: POST JSON, get back either the parsed body or a readable error.
export async function postJson<T>(url: string, payload: unknown): Promise<{ ok: true; body: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (res.ok && body) return { ok: true, body };
    return { ok: false, error: body?.error ?? "Bir hata oluştu. Lütfen tekrar dene." };
  } catch {
    return { ok: false, error: "Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene." };
  }
}
