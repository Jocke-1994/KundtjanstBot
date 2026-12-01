import { useState, useEffect, useEffectEvent } from "react";
import OnboardingWizardModal from "./OnboardingWizardModal";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

export default function CompaniesPanel({ token, onSessionExpired, onOpenKb }) {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [editPrompts, setEditPrompts] = useState({});
  const [editLogos, setEditLogos] = useState({});
  const [editNames, setEditNames] = useState({});
  const [editEscalationUrls, setEditEscalationUrls] = useState({});
  const [editEventsSearchUrls, setEditEventsSearchUrls] = useState({});
  const [editDiscordWebhooks, setEditDiscordWebhooks] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [copied, setCopied] = useState(null);
  const [showWizard, setShowWizard] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [kbOpenId, setKbOpenId] = useState(null);
  const [importingId, setImportingId] = useState(null);
  const [importResults, setImportResults] = useState({});
  const [clearingKbId, setClearingKbId] = useState(null);
  const [scrapeOpenId, setScrapeOpenId] = useState(null);
  const [scrapeUrls, setScrapeUrls] = useState({});
  const [scrapingId, setScrapingId] = useState(null);
  const [scrapeResults, setScrapeResults] = useState({});

  // Att öka reloadKey hämtar listan igen (t.ex. när guiden för nytt företag är klar).
  const [reloadKey, setReloadKey] = useState(0);
  const fetchCompanies = () => setReloadKey((k) => k + 1);
  const handleSessionExpired = useEffectEvent(() => onSessionExpired());

  useEffect(() => {
    fetch(`${API_URL}/api/admin/companies`, {
      headers: { "X-Admin-Token": token },
    })
      .then((res) => {
        if (res.status === 401) { handleSessionExpired(); return null; }
        if (!res.ok) throw new Error("Fel vid hämtning.");
        return res.json();
      })
      .then((d) => { if (d) setCompanies(d); })
      .catch(() => setError("Kunde inte hämta företag."))
      .finally(() => setLoading(false));
  }, [token, reloadKey]);

  async function toggleActive(company) {
    setSavingId(company.id);
    const res = await fetch(`${API_URL}/api/admin/companies/${company.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify({ isActive: !company.isActive }),
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) {
      const updated = await res.json();
      setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
    }
    setSavingId(null);
  }

  async function savePrompt(id) {
    setSavingId(id);
    const res = await fetch(`${API_URL}/api/admin/companies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify({
        name: editNames[id],
        systemPrompt: editPrompts[id],
        logoUrl: editLogos[id] ?? "",
        supportEscalationUrl: editEscalationUrls[id] ?? "",
        eventsSearchUrl: editEventsSearchUrls[id] ?? "",
        discordNotifyWebhookUrl: editDiscordWebhooks[id] ?? "",
      }),
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) {
      const updated = await res.json();
      setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
      setExpandedId(null);
    }
    setSavingId(null);
  }

  async function deleteCompany(company) {
    if (!window.confirm(`Ta bort "${company.name}"? Detta kan inte ångras.`)) return;
    setDeletingId(company.id);
    const res = await fetch(`${API_URL}/api/admin/companies/${company.id}`, {
      method: "DELETE",
      headers: { "X-Admin-Token": token },
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) setCompanies(prev => prev.filter(c => c.id !== company.id));
    else {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Kunde inte ta bort företaget.");
    }
    setDeletingId(null);
  }

  function copyKey(key, id) {
    navigator.clipboard.writeText(key).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    });
  }

  async function downloadTemplate(companyId) {
    const query = companyId ? `?companyId=${companyId}` : "";
    const res = await fetch(`${API_URL}/api/admin/kb/template${query}`, {
      headers: { "X-Admin-Token": token },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") ?? "";
    const match = disposition.match(/filename="?([^";\s]+)"?/);
    const filename = match?.[1] ?? "kb-mall.csv";
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importCsv(companyId, file) {
    if (!file) return;
    setImportingId(companyId);
    setImportResults((prev) => ({ ...prev, [companyId]: null }));
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_URL}/api/admin/kb/import/${companyId}`, {
      method: "POST",
      headers: { "X-Admin-Token": token },
      body: form,
    });
    if (res.status === 401) { onSessionExpired(); return; }
    const data = await res.json().catch(() => ({}));
    setImportResults((prev) => ({
      ...prev,
      [companyId]: res.ok
        ? { count: data.imported }
        : { error: data.error || "Något gick fel." },
    }));
    setImportingId(null);
  }

  async function clearKb(companyId, companyName) {
    if (!window.confirm(`Rensa all KB för "${companyName}"? Detta kan inte ångras.`)) return;
    setClearingKbId(companyId);
    const res = await fetch(`${API_URL}/api/admin/kb/${companyId}`, {
      method: "DELETE",
      headers: { "X-Admin-Token": token },
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) {
      const data = await res.json();
      setCompanies(prev => prev.map(c => c.id === companyId ? { ...c, kbCount: 0 } : c));
      setImportResults(prev => ({ ...prev, [companyId]: { count: 0, cleared: data.deleted } }));
    }
    setClearingKbId(null);
  }

  async function scrapeUrl(companyId) {
    const url = scrapeUrls[companyId]?.trim();
    if (!url) return;
    setScrapingId(companyId);
    setScrapeResults((prev) => ({ ...prev, [companyId]: null }));
    const res = await fetch(`${API_URL}/api/admin/kb/scrape/${companyId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify({ url }),
    });
    if (res.status === 401) { onSessionExpired(); return; }
    const data = await res.json().catch(() => ({}));
    setScrapeResults((prev) => ({
      ...prev,
      [companyId]: res.ok
        ? { count: data.imported }
        : { error: data.error || "Något gick fel." },
    }));
    setScrapingId(null);
  }

  function toggleExpand(company) {
    if (expandedId === company.id) {
      setExpandedId(null);
    } else {
      setExpandedId(company.id);
      setEditNames(prev => ({ ...prev, [company.id]: company.name }));
      setEditPrompts(prev => ({ ...prev, [company.id]: company.systemPrompt }));
      setEditLogos(prev => ({ ...prev, [company.id]: company.logoUrl ?? "" }));
      setEditEscalationUrls(prev => ({ ...prev, [company.id]: company.supportEscalationUrl ?? "" }));
      setEditEventsSearchUrls(prev => ({ ...prev, [company.id]: company.eventsSearchUrl ?? "" }));
      setEditDiscordWebhooks(prev => ({ ...prev, [company.id]: company.discordNotifyWebhookUrl ?? "" }));
    }
  }

  if (loading) return <div className="companies-empty">Laddar...</div>;
  if (error)   return <div className="companies-empty companies-empty--error">{error}</div>;

  return (
    <div className="companies-panel">
      <div className="companies-header">
        <span className="panel-title">Företag</span>
        <div className="companies-header-actions">
          <span className="companies-count">{companies.length} tenant{companies.length !== 1 ? "s" : ""}</span>
          <button className="company-btn company-btn--save" onClick={() => setShowWizard(true)}>
            + Nytt företag
          </button>
        </div>
      </div>

      {showWizard && (
        <OnboardingWizardModal
          token={token}
          onSessionExpired={onSessionExpired}
          onFinished={fetchCompanies}
          onClose={() => setShowWizard(false)}
        />
      )}

      <div className="companies-list">
        {companies.length === 0 && (
          <p className="companies-empty">Inga företag ännu. Skapa ett nedan.</p>
        )}

        {companies.map(c => (
          <div key={c.id} className={`company-card ${!c.isActive ? "company-card--inactive" : ""}`}>
            <div className="company-row">
              <div className="company-info">
                <div className="company-name-row">
                  {c.logoUrl && (
                    <img
                      className="company-logo-thumb"
                      src={c.logoUrl}
                      alt=""
                      onError={e => { e.target.style.display = "none"; }}
                    />
                  )}
                  <span className="company-name">{c.name}</span>
                  <span className="company-kb-count">
                    {c.kbCount > 0 ? `${c.kbCount} KB-poster` : "Ingen KB"}
                  </span>
                </div>
                <button
                  className={`company-key ${copied === c.id ? "company-key--copied" : ""}`}
                  onClick={() => copyKey(c.apiKey, c.id)}
                  title="Klicka för att kopiera"
                >
                  {copied === c.id ? "✓ Kopierad" : c.apiKey}
                </button>
              </div>
              <div className="company-actions">
                <span className={`company-badge ${c.isActive ? "company-badge--active" : "company-badge--inactive"}`}>
                  {c.isActive ? "Aktiv" : "Inaktiv"}
                </span>
                <button
                  className="company-btn company-btn--toggle"
                  onClick={() => toggleActive(c)}
                  disabled={savingId === c.id}
                >
                  {c.isActive ? "Inaktivera" : "Aktivera"}
                </button>
                <button
                  className={`company-btn company-btn--edit ${expandedId === c.id ? "company-btn--edit-active" : ""}`}
                  onClick={() => toggleExpand(c)}
                >
                  Systemprompt
                </button>
                <button
                  className={`company-btn company-btn--kb ${kbOpenId === c.id ? "company-btn--edit-active" : ""}`}
                  onClick={() => setKbOpenId(kbOpenId === c.id ? null : c.id)}
                >
                  Importera KB
                </button>
                <button
                  className="company-btn"
                  onClick={() => onOpenKb(c.id, c.name)}
                  title="Gå till kunskapsbasen för detta företag"
                >
                  Kunskapsbas →
                </button>
                <button
                  className={`company-btn company-btn--scrape ${scrapeOpenId === c.id ? "company-btn--edit-active" : ""}`}
                  onClick={() => setScrapeOpenId(scrapeOpenId === c.id ? null : c.id)}
                >
                  Scrapa hemsida
                </button>
                {c.id !== 1 && (
                  <button
                    className="company-btn company-btn--delete"
                    onClick={() => deleteCompany(c)}
                    disabled={deletingId === c.id}
                    title="Ta bort företag"
                  >
                    {deletingId === c.id ? "..." : "✕"}
                  </button>
                )}
              </div>
            </div>

            {kbOpenId === c.id && (
              <div className="company-kb-import">
                <div className="company-kb-header">
                  <span className="company-kb-title">Importera kunskapsbas (CSV)</span>
                  <button className="company-kb-template" onClick={() => downloadTemplate(c.id)}>
                    Ladda ner mall (CSV)
                  </button>
                </div>
                <div className="company-kb-section">
                  <p className="company-kb-hint">Fyll i mallen med Kategori, Fråga och Svar — en rad per fråga.</p>
                  <div className="company-kb-url-row">
                    <button className="company-kb-template" onClick={() => downloadTemplate(c.id)}>Ladda ner mall</button>
                    <input
                      className="company-kb-file"
                      type="file"
                      accept=".csv,text/csv"
                      disabled={importingId === c.id}
                      onChange={(e) => importCsv(c.id, e.target.files?.[0])}
                    />
                  </div>
                  {importingId === c.id && (
                    <p className="company-kb-status company-kb-status--loading">Importerar...</p>
                  )}
                  {importResults[c.id]?.count != null && (
                    <p className="company-kb-status company-kb-status--ok">✓ {importResults[c.id].count} frågor importerade</p>
                  )}
                  {importResults[c.id]?.error && (
                    <p className="company-kb-status company-kb-status--error">{importResults[c.id].error}</p>
                  )}
                  {importResults[c.id]?.cleared != null && (
                    <p className="company-kb-status company-kb-status--ok">✓ {importResults[c.id].cleared} poster rensade</p>
                  )}
                </div>
                {c.kbCount > 0 && (
                  <div className="company-kb-clear-row">
                    <button
                      className="company-btn company-btn--delete"
                      onClick={() => clearKb(c.id, c.name)}
                      disabled={clearingKbId === c.id}
                    >
                      {clearingKbId === c.id ? "Rensar..." : `Rensa KB (${c.kbCount} poster)`}
                    </button>
                  </div>
                )}
              </div>
            )}

            {scrapeOpenId === c.id && (
              <div className="company-kb-import">
                <div className="company-kb-header">
                  <span className="company-kb-title">Scrapa hemsida</span>
                </div>
                <div className="company-kb-section">
                  <p className="company-kb-hint">Ange URL till en supportsida eller FAQ — appen läser igenom sidan och skapar frågor och svar automatiskt.</p>
                  <div className="company-kb-url-row">
                    <input
                      className="company-kb-url-input"
                      type="url"
                      placeholder="https://foretaget.se/support"
                      value={scrapeUrls[c.id] ?? ""}
                      onChange={(e) => setScrapeUrls((prev) => ({ ...prev, [c.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && scrapeUrl(c.id)}
                      disabled={scrapingId === c.id}
                    />
                    <button
                      className="company-btn company-btn--save"
                      onClick={() => scrapeUrl(c.id)}
                      disabled={scrapingId === c.id || !scrapeUrls[c.id]?.trim()}
                    >
                      {scrapingId === c.id ? "Hämtar..." : "Hämta"}
                    </button>
                  </div>
                  {scrapingId === c.id && (
                    <p className="company-kb-status company-kb-status--loading">Läser sidan och extraherar frågor med AI — kan ta 10–20 sekunder...</p>
                  )}
                  {scrapeResults[c.id]?.count != null && (
                    <p className="company-kb-status company-kb-status--ok">✓ {scrapeResults[c.id].count} frågor extraherade och importerade</p>
                  )}
                  {scrapeResults[c.id]?.error && (
                    <p className="company-kb-status company-kb-status--error">{scrapeResults[c.id].error}</p>
                  )}
                </div>
              </div>
            )}

            {expandedId === c.id && (
              <div className="company-prompt-edit">
                <div className="company-logo-row">
                  <label className="company-logo-label">Företagsnamn</label>
                  <input
                    className="company-logo-input"
                    type="text"
                    placeholder="Företagsnamn"
                    value={editNames[c.id] ?? ""}
                    onChange={e => setEditNames(prev => ({ ...prev, [c.id]: e.target.value }))}
                  />
                </div>
                <div className="company-logo-row">
                  <label className="company-logo-label">Logotyp-URL</label>
                  <div className="company-logo-input-wrap">
                    <input
                      className="company-logo-input"
                      type="url"
                      placeholder="https://foretaget.se/logo.png"
                      value={editLogos[c.id] ?? ""}
                      onChange={e => setEditLogos(prev => ({ ...prev, [c.id]: e.target.value }))}
                    />
                    {editLogos[c.id] && (
                      <img
                        className="company-logo-preview"
                        src={editLogos[c.id]}
                        alt="Förhandsvisning"
                        onError={e => { e.target.style.display = "none"; }}
                        onLoad={e => { e.target.style.display = "block"; }}
                      />
                    )}
                  </div>
                </div>
                <div className="company-logo-row">
                  <label className="company-logo-label">Supportinkorg-URL (eskalering)</label>
                  <input
                    className="company-logo-input"
                    type="url"
                    placeholder="https://kund.se/api/support/tickets"
                    value={editEscalationUrls[c.id] ?? ""}
                    onChange={e => setEditEscalationUrls(prev => ({ ...prev, [c.id]: e.target.value }))}
                  />
                  <p className="company-kb-hint">Om ifylld visas en "Prata med support"-knapp i chatten som skickar konversationen hit.</p>
                </div>
                <div className="company-logo-row">
                  <label className="company-logo-label">Sök-URL för live-händelser</label>
                  <input
                    className="company-logo-input"
                    type="url"
                    placeholder="https://kund.se/api/events/search-public"
                    value={editEventsSearchUrls[c.id] ?? ""}
                    onChange={e => setEditEventsSearchUrls(prev => ({ ...prev, [c.id]: e.target.value }))}
                  />
                  <p className="company-kb-hint">Om ifylld kan boten söka efter faktiska händelser (t.ex. "Vad har hänt i Stockholm idag?") via detta API, istället för att bara avvisa frågan.</p>
                </div>
                <div className="company-logo-row">
                  <label className="company-logo-label">Discord-webhook (notiser)</label>
                  <input
                    className="company-logo-input"
                    type="url"
                    placeholder="https://discord.com/api/webhooks/..."
                    value={editDiscordWebhooks[c.id] ?? ""}
                    onChange={e => setEditDiscordWebhooks(prev => ({ ...prev, [c.id]: e.target.value }))}
                  />
                  <p className="company-kb-hint">Om ifylld skickas en Discord-notis (fråga + svar) för varenda inkommande fråga från denna tenant.</p>
                </div>
                <textarea
                  className="company-prompt-textarea"
                  value={editPrompts[c.id] ?? ""}
                  onChange={e => setEditPrompts(prev => ({ ...prev, [c.id]: e.target.value }))}
                  rows={6}
                  placeholder="Systemprompt för denna tenant..."
                />
                <div className="company-prompt-actions">
                  <button
                    className="company-btn company-btn--save"
                    onClick={() => savePrompt(c.id)}
                    disabled={savingId === c.id}
                  >
                    {savingId === c.id ? "Sparar..." : "Spara"}
                  </button>
                  <button className="company-btn" onClick={() => setExpandedId(null)}>
                    Avbryt
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
