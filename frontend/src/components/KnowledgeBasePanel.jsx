import { useState, useEffect, useEffectEvent } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";
const LEVEL_TITLE = { B: "Bekräftad", R: "Rimlig", H: "Hänvisa", AI: "AI-genererat" };

function GlobalView({ companies, onSelectTenant }) {
  return (
    <div className="reports-content">
      <div className="reports-section">
        <h3 className="reports-section-title">Företag</h3>
        <table className="reports-table">
          <thead>
            <tr>
              <th>Företag</th>
              <th>KB-poster</th>
            </tr>
          </thead>
          <tbody>
            {companies.map(c => (
              <tr
                key={c.id}
                className="reports-table-row"
                onClick={() => onSelectTenant(c.id, c.name)}
              >
                <td className="reports-tenant-name">{c.name}</td>
                <td>{c.kbCount > 0 ? `${c.kbCount} poster` : "Ingen KB"}</td>
              </tr>
            ))}
            {companies.length === 0 && (
              <tr><td colSpan={2} className="reports-empty">Inga företag.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EntryRow({ entry, token, companyId, onSessionExpired, onUpdated, onDeleted }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ category: entry.category, question: entry.question, answer: entry.answer });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function save() {
    if (!form.question.trim() || !form.answer.trim()) return;
    setSaving(true);
    const res = await fetch(`${API_URL}/api/admin/kb/${companyId}/entry/${entry.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify(form),
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) {
      const updated = await res.json();
      onUpdated(updated);
      setEditing(false);
    }
    setSaving(false);
  }

  async function remove() {
    if (!window.confirm("Ta bort den här posten?")) return;
    setDeleting(true);
    const res = await fetch(`${API_URL}/api/admin/kb/${companyId}/entry/${entry.id}`, {
      method: "DELETE",
      headers: { "X-Admin-Token": token },
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) onDeleted(entry.id);
    setDeleting(false);
  }

  if (editing) {
    return (
      <div className="company-prompt-edit">
        <input
          className="company-create-input"
          value={form.category}
          onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
          placeholder="Kategori"
        />
        <input
          className="company-create-input"
          value={form.question}
          onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
          placeholder="Fråga"
        />
        <textarea
          className="company-prompt-textarea"
          rows={3}
          value={form.answer}
          onChange={e => setForm(f => ({ ...f, answer: e.target.value }))}
          placeholder="Svar"
        />
        <div className="company-prompt-actions">
          <button className="company-btn company-btn--save" onClick={save} disabled={saving}>
            {saving ? "Sparar..." : "Spara"}
          </button>
          <button className="company-btn" onClick={() => setEditing(false)}>Avbryt</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`kb-qa${entry.level === "AI" ? " kb-qa--ai" : ""}`}>
      <div className="kb-question">{entry.question}</div>
      <div className="kb-answer">
        <span className={`kb-badge ${entry.level}`} title={LEVEL_TITLE[entry.level]}>{entry.level}</span>
        {entry.answer}
      </div>
      <div className="company-prompt-actions">
        <button className="company-btn company-btn--edit" onClick={() => setEditing(true)}>Ändra</button>
        <button className="company-btn company-btn--delete" onClick={remove} disabled={deleting}>
          {deleting ? "..." : "Ta bort"}
        </button>
      </div>
    </div>
  );
}

function TenantView({ companyId, companyName, token, onBack, onSessionExpired }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ category: "", question: "", answer: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const handleSessionExpired = useEffectEvent(() => onSessionExpired());

  // Visa laddning direkt när man byter företag.
  const [prevCompanyId, setPrevCompanyId] = useState(companyId);
  if (companyId !== prevCompanyId) {
    setPrevCompanyId(companyId);
    setLoading(true);
  }

  useEffect(() => {
    fetch(`${API_URL}/api/admin/kb/${companyId}`, { headers: { "X-Admin-Token": token } })
      .then(res => {
        if (res.status === 401) { handleSessionExpired(); return null; }
        return res.json();
      })
      .then(d => { if (d) setEntries(d); })
      .finally(() => setLoading(false));
  }, [companyId, token]);

  async function addEntry(e) {
    e.preventDefault();
    setCreateError("");
    if (!form.question.trim() || !form.answer.trim()) { setCreateError("Fråga och svar krävs."); return; }
    setCreating(true);
    const res = await fetch(`${API_URL}/api/admin/kb/${companyId}/entry`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify(form),
    });
    if (res.status === 401) { onSessionExpired(); return; }
    if (res.ok) {
      const created = await res.json();
      setEntries(prev => [...prev, created]);
      setForm({ category: "", question: "", answer: "" });
    } else {
      setCreateError("Kunde inte skapa posten.");
    }
    setCreating(false);
  }

  const filtered = search.trim()
    ? entries.filter(e =>
        e.question.toLowerCase().includes(search.toLowerCase()) ||
        e.answer.toLowerCase().includes(search.toLowerCase()) ||
        e.category.toLowerCase().includes(search.toLowerCase()))
    : entries;

  const grouped = filtered.reduce((acc, e) => {
    (acc[e.category] ??= []).push(e);
    return acc;
  }, {});

  if (loading) return <div className="reports-loading">Laddar...</div>;

  return (
    <div className="reports-content">
      <button className="reports-back" onClick={onBack}>← Tillbaka</button>
      <h2 className="reports-tenant-title">{companyName} — {entries.length} poster</h2>

      <input
        className="company-create-input"
        placeholder="Sök i fråga, svar eller kategori..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      <div className="kb-content" style={{ padding: 0, marginTop: 16, flex: "none", overflow: "visible" }}>
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="kb-topic">
            <h3 className="kb-topic-title">{category}</h3>
            {items.map(entry => (
              <EntryRow
                key={entry.id}
                entry={entry}
                token={token}
                companyId={companyId}
                onSessionExpired={onSessionExpired}
                onUpdated={updated => setEntries(prev => prev.map(e => e.id === updated.id ? updated : e))}
                onDeleted={id => setEntries(prev => prev.filter(e => e.id !== id))}
              />
            ))}
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="reports-empty">{search ? "Inga träffar." : "Ingen kunskapsbas ännu. Lägg till en post nedan."}</p>
        )}
      </div>

      <form className="company-create" onSubmit={addEntry} style={{ marginTop: 24 }}>
        <h3 className="company-create-title">Lägg till ny post</h3>
        {createError && <p className="company-create-error">{createError}</p>}
        <input
          className="company-create-input"
          placeholder="Kategori"
          value={form.category}
          onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
        />
        <input
          className="company-create-input"
          placeholder="Fråga"
          value={form.question}
          onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
        />
        <textarea
          className="company-create-textarea"
          placeholder="Svar"
          rows={3}
          value={form.answer}
          onChange={e => setForm(f => ({ ...f, answer: e.target.value }))}
        />
        <button className="company-create-btn" type="submit" disabled={creating}>
          {creating ? "Skapar..." : "+ Lägg till post"}
        </button>
      </form>
    </div>
  );
}

export default function KnowledgeBasePanel({ token, onSessionExpired, initialTenant }) {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTenant, setSelectedTenant] = useState(initialTenant ?? null);
  const handleSessionExpired = useEffectEvent(() => onSessionExpired());

  useEffect(() => {
    fetch(`${API_URL}/api/admin/companies`, { headers: { "X-Admin-Token": token } })
      .then(res => {
        if (res.status === 401) { handleSessionExpired(); return null; }
        return res.json();
      })
      .then(d => { if (d) setCompanies(d); })
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="reports-panel">
      <div className="companies-header">
        <span className="panel-title">Kunskapsbas</span>
        {selectedTenant && <span className="companies-count">{selectedTenant.name}</span>}
      </div>

      {loading && <div className="reports-loading">Laddar...</div>}

      {!loading && !selectedTenant && (
        <GlobalView companies={companies} onSelectTenant={(id, name) => setSelectedTenant({ id, name })} />
      )}

      {selectedTenant && (
        <TenantView
          companyId={selectedTenant.id}
          companyName={selectedTenant.name}
          token={token}
          onBack={() => setSelectedTenant(null)}
          onSessionExpired={onSessionExpired}
        />
      )}
    </div>
  );
}
