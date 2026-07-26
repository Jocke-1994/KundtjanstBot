import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

// Mock-nivåer — innehållet är preliminärt och kan ändras när riktiga planer är beslutade.
const PRICING_TIERS = [
  {
    name: "Bas",
    kb: "Upp till 50 KB-frågor",
    conversations: "200 konversationer/mån",
    logo: false,
    scrape: false,
    prioritySupport: false,
  },
  {
    name: "Standard",
    kb: "Upp till 300 KB-frågor",
    conversations: "1 000 konversationer/mån",
    logo: true,
    scrape: true,
    prioritySupport: false,
  },
  {
    name: "Premium",
    kb: "Obegränsat antal KB-frågor",
    conversations: "Obegränsat antal konversationer",
    logo: true,
    scrape: true,
    prioritySupport: true,
  },
];

export default function OnboardingWizardModal({ token, onClose, onFinished, onSessionExpired }) {
  const [step, setStep] = useState("form"); // form | creating | scraping | done
  const [form, setForm] = useState({ name: "", website: "", pricingPlan: "" });
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copiedField, setCopiedField] = useState(null); // "link" | "embed" | null

  const busy = step === "creating" || step === "scraping";

  function copyField(field, text) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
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

  const chatLink = result ? `${window.location.origin}/chat/${result.company.id}` : "";
  const embedSnippet = result
    ? `<script src="${API_URL}/chat.js" data-api-key="${result.company.apiKey}"></script>`
    : "";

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
              placeholder="https://foretaget.se"
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
            />
            <p className="wizard-hint">Läses automatiskt in som startkunskap — en support- eller FAQ-sida ger bäst resultat.</p>

            <label className="wizard-label">Prisplan (valfritt)</label>
            <p className="wizard-hint">Preliminärt innehåll — ändras när riktiga nivåer är beslutade.</p>
            <div className="wizard-tier-picker">
              {PRICING_TIERS.map((tier) => {
                const selected = form.pricingPlan === tier.name;
                return (
                  <button
                    key={tier.name}
                    type="button"
                    className={`wizard-tier-card ${selected ? "wizard-tier-card--selected" : ""}`}
                    onClick={() => setForm((f) => ({ ...f, pricingPlan: selected ? "" : tier.name }))}
                  >
                    <span className="wizard-tier-name">{tier.name}</span>
                    <span className="wizard-tier-feature">{tier.kb}</span>
                    <span className="wizard-tier-feature">{tier.conversations}</span>
                    <span className={`wizard-tier-feature ${tier.logo ? "" : "wizard-tier-feature--no"}`}>
                      {tier.logo ? "✓" : "✕"} Egen logotyp
                    </span>
                    <span className={`wizard-tier-feature ${tier.scrape ? "" : "wizard-tier-feature--no"}`}>
                      {tier.scrape ? "✓" : "✕"} AI-scrapning
                    </span>
                    <span className={`wizard-tier-feature ${tier.prioritySupport ? "" : "wizard-tier-feature--no"}`}>
                      {tier.prioritySupport ? "✓" : "✕"} Prioriterad support
                    </span>
                  </button>
                );
              })}
            </div>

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

            <div className="wizard-delivery-row">
              <div className="wizard-delivery-col">
                <span className="wizard-label">Chattlänk — för kunder utan utvecklare</span>
                <button
                  className={`company-key wizard-delivery-link ${copiedField === "link" ? "company-key--copied" : ""}`}
                  onClick={() => copyField("link", chatLink)}
                  title="Klicka för att kopiera"
                >
                  {copiedField === "link" ? "✓ Kopierad" : chatLink}
                </button>
              </div>

              <div className="wizard-delivery-col">
                <span className="wizard-label">Embedkod — för kunder med utvecklare</span>
                <pre className="wizard-embed-code">{embedSnippet}</pre>
                <button
                  className={`company-btn ${copiedField === "embed" ? "company-btn--save" : ""}`}
                  onClick={() => copyField("embed", embedSnippet)}
                >
                  {copiedField === "embed" ? "✓ Kopierad" : "Kopiera embedkod"}
                </button>
              </div>
            </div>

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
