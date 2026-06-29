import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

export default function CompaniesPanel({ token, onSessionExpired }) {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [editPrompts, setEditPrompts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [copied, setCopied] = useState(null);
  const [form, setForm] = useState({ name: "", systemPrompt: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  async function fetchCompanies() {
    try {
      const res = await fetch(`${API_URL}/api/admin/companies`, {
        headers: { "X-Admin-Token": token },
      });
      if (res.status === 401) { onSessionExpired(); return; }
      if (!res.ok) throw new Error("Fel vid hämtning.");
      setCompanies(await res.json());
    } catch {
      setError("Kunde inte hämta företag.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchCompanies(); }, []);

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
      body: JSON.stringify({ systemPrompt: editPrompts[id] }),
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

  async function createCompany(e) {
    e.preventDefault();
    setCreateError("");
    if (!form.name.trim()) { setCreateError("Namn krävs."); return; }
    setCreating(true);
    const res = await fetch(`${API_URL}/api/admin/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify({ name: form.name, systemPrompt: form.systemPrompt }),
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) {
      const created = await res.json();
      setCompanies(prev => [...prev, created]);
      setForm({ name: "", systemPrompt: "" });
    } else {
      setCreateError("Kunde inte skapa företag.");
    }
    setCreating(false);
  }

  function copyKey(key, id) {
    navigator.clipboard.writeText(key).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    });
  }

  function toggleExpand(company) {
    if (expandedId === company.id) {
      setExpandedId(null);
    } else {
      setExpandedId(company.id);
      setEditPrompts(prev => ({ ...prev, [company.id]: company.systemPrompt }));
    }
  }

  if (loading) return <div className="companies-empty">Laddar...</div>;
  if (error)   return <div className="companies-empty companies-empty--error">{error}</div>;

  return (
    <div className="companies-panel">
      <div className="companies-header">
        <span className="panel-title">Företag</span>
        <span className="companies-count">{companies.length} tenant{companies.length !== 1 ? "s" : ""}</span>
      </div>

      <div className="companies-list">
        {companies.length === 0 && (
          <p className="companies-empty">Inga företag ännu. Skapa ett nedan.</p>
        )}

        {companies.map(c => (
          <div key={c.id} className={`company-card ${!c.isActive ? "company-card--inactive" : ""}`}>
            <div className="company-row">
              <div className="company-info">
                <span className="company-name">{c.name}</span>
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

            {expandedId === c.id && (
              <div className="company-prompt-edit">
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

      <form className="company-create" onSubmit={createCompany}>
        <h3 className="company-create-title">Skapa nytt företag</h3>
        {createError && <p className="company-create-error">{createError}</p>}
        <input
          className="company-create-input"
          type="text"
          placeholder="Företagsnamn"
          value={form.name}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
        />
        <textarea
          className="company-create-textarea"
          placeholder="Systemprompt (valfritt)"
          value={form.systemPrompt}
          onChange={e => setForm(f => ({ ...f, systemPrompt: e.target.value }))}
          rows={4}
        />
        <button className="company-create-btn" type="submit" disabled={creating}>
          {creating ? "Skapar..." : "+ Skapa företag"}
        </button>
      </form>
    </div>
  );
}
