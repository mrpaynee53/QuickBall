import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";

/** TEMPORARY: shown only to the owner. Removed when claims and packs exist (steps c and d). */
export function DevGrantPanel() {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Test kartı ekle</h2>
        <span className="badge">Geçici</span>
      </div>
      <form className="filters" method="post" action="/api/dev/grant-cards">
        <Select
          id="pool"
          label="Havuz"
          placeholder="Seç"
          required
          options={[
            { value: "claim", label: "Claim havuzu (Gold, Silver, Bronze)" },
            { value: "gold", label: "Gold" },
            { value: "special", label: "Special (TOTW, UCL, Thunderstruck)" },
            { value: "icon", label: "Icon" },
          ]}
        />
        <Field id="count" label="Kaç kart (1-24)" type="number" inputMode="numeric" min={1} max={24} defaultValue={12} required />
        <div className="filters-actions">
          <Button variant="primary" type="submit">
            Kart ekle
          </Button>
        </div>
      </form>
    </section>
  );
}
