import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

export default function OnboardingWizardModal({ token, onClose, onFinished, onSessionExpired }) {
  const [step, setStep] = useState("form"); // form | creating | scraping | done
  const [form, setForm] = useState({ name: "", website: "", pricingPlan: "" });
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const busy = step === "creating" || step === "scraping";

  function copyKey(key) {
    navigator.clipboard.writeText(key).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) { setError("Namn krävs."); return; }

    setStep("creating");
    let created;
    try {
      const res = await fetch(`${API_URL}/api/admin/companies`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Token": token },
        body: JSON.stringify({
          name: form.name.trim(),
          systemPrompt: "",
          website: form.website.trim() || null,
          pricingPlan: form.pricingPlan.trim() || null,
        }),
      });
      if (res.status === 401) { onSessionExpired(); return; }
      if (!res.ok) { setStep("form"); setError("Kunde inte skapa företaget."); return; }
      created = await res.json();
    } catch {
      setStep("form");
      setError("Kunde inte nå servern.");
      return;
    }

    const website = form.website.trim();
    if (!website) {
      setResult({ company: created, kbCount: null, scrapeError: null });
      setStep("done");
      onFinished();
      return;
    }

    setStep("scraping");
    try {
      const scrapeRes = await fetch(`${API_URL}/api/admin/kb/scrape/${created.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Token": token },
        body: JSON.stringify({ url: website }),
      });
      if (scrapeRes.status === 401) { onSessionExpired(); return; }
      const scrapeData = await scrapeRes.json().catch(() => ({}));
      setResult({
        company: created,
        kbCount: scrapeRes.ok ? scrapeData.imported : null,
        scrapeError: scrapeRes.ok ? null : (scrapeData.error || "Kunde inte läsa hemsidan."),
      });
    } catch {
      setResult({ company: created, kbCount: null, scrapeError: "Kunde inte nå servern." });
    }
    setStep("done");
    onFinished();
  }

  function handleOverlayClick() {
    if (!busy) onClose();
  }

  return (
    <div className="wizard-overlay" onClick={handleOverlayClick}>
      <div className="wizard-modal" onClick={(e) => e.stopPropagation()}>
        {step === "form" && (
          <form onSubmit={handleSubmit}>
            <h2 className="wizard-title">Nytt företag</h2>
            {error && <p className="wizard-error">{error}</p>}

            <label className="wizard-label">Namn</label>
            <input
              className="company-create-input"
              type="text"
              placeholder="Företagsnamn"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
            />

            <label className="wizard-label">Hemsida (valfritt)</label>
            <input
              className="company-create-input"
              type="url"
              placeholder="https://foretaget.se/support"
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
            />
            <p className="wizard-hint">Om angiven läses sidan automatiskt in som startkunskap.</p>

            <label className="wizard-label">Prisplan (valfritt)</label>
            <input
              className="company-create-input"
              type="text"
              placeholder="T.ex. Bas, Standard, Premium"
              value={form.pricingPlan}
              onChange={(e) => setForm((f) => ({ ...f, pricingPlan: e.target.value }))}
            />

            <div className="wizard-actions">
              <button type="button" className="company-btn" onClick={onClose}>Avbryt</button>
              <button type="submit" className="company-btn company-btn--save">Skapa företag</button>
            </div>
          </form>
        )}

        {step === "creating" && (
          <p className="wizard-status wizard-status--loading">Skapar företaget...</p>
        )}

        {step === "scraping" && (
          <p className="wizard-status wizard-status--loading">
            Läser hemsidan och extraherar frågor med AI — kan ta 10–20 sekunder...
          </p>
        )}

        {step === "done" && result && (
          <div className="wizard-done">
            <h2 className="wizard-title">✓ {result.company.name} skapat</h2>

            <span className="wizard-label">API-nyckel</span>
            <button
              className={`company-key ${copied ? "company-key--copied" : ""}`}
              onClick={() => copyKey(result.company.apiKey)}
              title="Klicka för att kopiera"
            >
              {copied ? "✓ Kopierad" : result.company.apiKey}
            </button>

            {result.kbCount != null && (
              <p className="wizard-status wizard-status--ok">
                ✓ {result.kbCount} frågor importerade från hemsidan
              </p>
            )}
            {result.scrapeError && (
              <p className="wizard-status wizard-status--error">
                Hemsidan kunde inte läsas: {result.scrapeError} Du kan försöka igen senare via "Scrapa hemsida" på företagskortet.
              </p>
            )}
            {!form.website.trim() && (
              <p className="wizard-hint">
                Ingen hemsida angavs — kunskapsbasen är tom. Lägg till frågor via CSV-import eller "Scrapa hemsida" senare.
              </p>
            )}

            <div className="wizard-actions">
              <button className="company-btn company-btn--save" onClick={onClose}>Klar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
