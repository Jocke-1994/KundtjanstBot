import { useState, useEffect, useEffectEvent } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";
const SOURCE_LABEL = { kb: "KB", ai: "Claude", blocked: "Blockad" };

function truncate(str, n) {
  return str.length > n ? str.slice(0, n) + "…" : str;
}

function formatSek(value) {
  return `${value.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function StatCard({ label, value, sub }) {
  return (
    <div className="stat-card">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

function SourceBar({ label, count, total, color }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="source-bar">
      <div className="source-bar-label">
        <span>{label}</span>
        <span>{count} ({pct}%)</span>
      </div>
      <div className="source-bar-track">
        <div className="source-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function GlobalView({ data, onSelectTenant }) {
  return (
    <div className="reports-content">
      <div className="stat-cards">
        <StatCard label="Aktiva tenants"      value={data.activeTenants} />
        <StatCard label="Totalt konversationer" value={data.totalConversations} />
        <StatCard label="Tokens in (totalt)"  value={data.totalTokensIn.toLocaleString("sv-SE")} />
        <StatCard label="Tokens ut (totalt)"  value={data.totalTokensOut.toLocaleString("sv-SE")} />
        <StatCard label="Uppskattad kostnad" value={formatSek(data.totalEstimatedCostSek)} sub="Claude API, ca-pris" />
      </div>

      <div className="reports-section">
        <h3 className="reports-section-title">Tenants</h3>
        <table className="reports-table">
          <thead>
            <tr>
              <th>Företag</th>
              <th>Status</th>
              <th>Konversationer</th>
              <th>Tokens in</th>
              <th>Tokens ut</th>
              <th>Kostnad</th>
              <th>Snitt (ms)</th>
            </tr>
          </thead>
          <tbody>
            {data.tenants.map(t => (
              <tr
                key={t.id}
                className="reports-table-row"
                onClick={() => onSelectTenant(t.id, t.name)}
              >
                <td className="reports-tenant-name">{t.name}</td>
                <td>
                  <span className={`company-badge ${t.isActive ? "company-badge--active" : "company-badge--inactive"}`}>
                    {t.isActive ? "Aktiv" : "Inaktiv"}
                  </span>
                </td>
                <td>{t.conversations}</td>
                <td>{t.tokensIn.toLocaleString("sv-SE")}</td>
                <td>{t.tokensOut.toLocaleString("sv-SE")}</td>
                <td>{formatSek(t.estimatedCostSek)}</td>
                <td>{t.avgLatencyMs > 0 ? `${t.avgLatencyMs} ms` : "—"}</td>
              </tr>
            ))}
            {data.tenants.length === 0 && (
              <tr><td colSpan={7} className="reports-empty">Inga tenants.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DailyVolumeRow({ companyId, token, date, count }) {
  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggle = () => {
    if (count === 0) return;
    if (!open && conversations === null) {
      setLoading(true);
      fetch(`${API_URL}/api/admin/reports/${companyId}/day/${date}`, {
        headers: { "X-Admin-Token": token },
      })
        .then(res => (res.ok ? res.json() : { conversations: [] }))
        .then(d => setConversations(d.conversations ?? []))
        .catch(() => setConversations([]))
        .finally(() => setLoading(false));
    }
    setOpen(o => !o);
  };

  return (
    <>
      <tr
        className={`${count === 0 ? "" : "reports-table-row"}${open ? " log-row--open" : ""}`}
        onClick={toggle}
      >
        <td className="reports-mono">{date}</td>
        <td>{count}</td>
      </tr>
      {open && (
        <tr className="log-detail-row">
          <td colSpan={2}>
            {loading ? (
              <p className="reports-empty">Laddar...</p>
            ) : conversations.length === 0 ? (
              <p className="reports-empty">Inga konversationer denna dag.</p>
            ) : (
              <div className="log-detail">
                {conversations.map((c, i) => (
                  <div key={i} className="log-detail-block">
                    <span className="log-detail-label">
                      {formatTime(c.timestamp)} · <span className={`log-badge log-badge--${c.source}`}>{SOURCE_LABEL[c.source] ?? c.source}</span>
                    </span>
                    <p className="log-detail-text"><strong>Fråga:</strong> {c.question}</p>
                    <p className="log-detail-text"><strong>Svar:</strong> {c.answer}</p>
                  </div>
                ))}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

function TopQuestionRow({ companyId, token, question, count, fromDate, toDate }) {
  const [open, setOpen] = useState(false);
  const [occurrences, setOccurrences] = useState(null);
  const [loading, setLoading] = useState(false);

  const toggle = () => {
    if (!open && occurrences === null) {
      setLoading(true);
      const params = new URLSearchParams({ text: question });
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      fetch(`${API_URL}/api/admin/reports/${companyId}/question?${params.toString()}`, {
        headers: { "X-Admin-Token": token },
      })
        .then(res => (res.ok ? res.json() : { occurrences: [] }))
        .then(d => setOccurrences(d.occurrences ?? []))
        .catch(() => setOccurrences([]))
        .finally(() => setLoading(false));
    }
    setOpen(o => !o);
  };

  return (
    <li className={`reports-top-question${open ? " log-row--open" : ""}`} onClick={toggle}>
      <div className="reports-top-question-header">
        <span className="reports-question-text">{question}</span>
        <span className="reports-question-count">{count}×</span>
      </div>
      {open && (
        loading ? <p className="reports-empty">Laddar...</p> : (
          <div className="log-detail">
            {occurrences.map((o, i) => (
              <div key={i} className="log-detail-block">
                <span className="log-detail-label">
                  {new Date(o.timestamp).toLocaleDateString("sv-SE")} · {formatTime(o.timestamp)}
                </span>
                <p className="log-detail-text">{o.answer}</p>
              </div>
            ))}
          </div>
        )
      )}
    </li>
  );
}

function FeedbackListRow({ isPositive, question, answer, comment, createdAt }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`reports-top-question${open ? " log-row--open" : ""}`} onClick={() => setOpen(o => !o)}>
      <div className="reports-top-question-header">
        <span className="reports-question-text">
          {isPositive ? "👍" : "👎"} {truncate(question, 55)}
        </span>
        <span className="reports-question-count">{new Date(createdAt).toLocaleDateString("sv-SE")}</span>
      </div>
      {open && (
        <div className="log-detail">
          <div className="log-detail-block">
            <span className="log-detail-label">Fråga</span>
            <p className="log-detail-text">{question}</p>
          </div>
          <div className="log-detail-block">
            <span className="log-detail-label">Svar</span>
            <p className="log-detail-text">{answer}</p>
          </div>
          {comment && (
            <div className="log-detail-block">
              <span className="log-detail-label">Kommentar</span>
              <p className="log-detail-text">{comment}</p>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function TenantView({ companyId, companyName, token, onBack, onSessionExpired }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [feedbackList, setFeedbackList] = useState(null);
  const handleSessionExpired = useEffectEvent(() => onSessionExpired());

  // Nollställ laddning och fel direkt när företag eller filter ändras.
  const filterKey = `${companyId}|${fromDate}|${toDate}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setError(false);
    setLoading(true);
  }

  useEffect(() => {
    const params = new URLSearchParams();
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    const qs = params.toString();
    fetch(`${API_URL}/api/admin/reports/${companyId}${qs ? `?${qs}` : ""}`, {
      headers: { "X-Admin-Token": token },
    })
      .then(res => {
        if (res.status === 401) { handleSessionExpired(); return null; }
        if (!res.ok) { setError(true); return null; }
        return res.json();
      })
      .then(d => { if (d) setData(d); })
      .catch(() => setError(true))
      .finally(() => setLoading(false));

    fetch(`${API_URL}/api/admin/reports/${companyId}/feedbacks${qs ? `?${qs}` : ""}`, {
      headers: { "X-Admin-Token": token },
    })
      .then(res => (res.ok ? res.json() : null))
      .then(d => { if (d) setFeedbackList(d.feedbacks ?? []); })
      .catch(() => {});
  }, [companyId, fromDate, toDate, token]);

  const hasFilter = Boolean(fromDate || toDate);

  return (
    <div className="reports-content">
      <button className="reports-back" onClick={onBack}>← Tillbaka</button>
      <h2 className="reports-tenant-title">{companyName}</h2>

      <div className="reports-date-filter">
        <label>
          Från
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
        </label>
        <label>
          Till
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
        </label>
        {hasFilter && (
          <button className="reports-back" onClick={() => { setFromDate(""); setToDate(""); }}>
            Rensa filter
          </button>
        )}
      </div>

      {loading && <div className="reports-loading">Laddar...</div>}
      {!loading && error && (
        <p className="reports-empty">Kunde inte hämta rapporten för {companyName}. Försök igen senare.</p>
      )}
      {!loading && !error && data && (() => {
        const { total, sourceBreakdown: sb, avgLatencyMs, avgTokensOut, estimatedCostSek, dailyVolume, topQuestions, feedback: fb } = data;
        const kbPct = total > 0 ? Math.round((sb.kb / total) * 100) : 0;
        const fbTotal = fb ? fb.positive + fb.negative : 0;
        const fbPosPct = fbTotal > 0 ? Math.round((fb.positive / fbTotal) * 100) : null;

        return (
          <>
            <div className="stat-cards">
              <StatCard label="Konversationer" value={total} />
              <StatCard label="KB-träff" value={`${kbPct}%`} sub={`${sb.kb} av ${total}`} />
              <StatCard label="Snitt svarstid" value={avgLatencyMs > 0 ? `${avgLatencyMs} ms` : "—"} />
              <StatCard label="Snitt tokens/svar" value={avgTokensOut > 0 ? avgTokensOut : "—"} />
              <StatCard label="Uppskattad kostnad" value={formatSek(estimatedCostSek)} sub={hasFilter ? "Vald period" : "7 dagar"} />
              {fb && <StatCard label="Nöjdhet" value={fbPosPct !== null ? `${fbPosPct}%` : "—"} sub={fbTotal > 0 ? `${fb.positive} 👍 · ${fb.negative} 👎` : "Ingen feedback"} />}
            </div>

            <div className="reports-section">
              <h3 className="reports-section-title">Källfördelning</h3>
              <SourceBar label="KB-träff"  count={sb.kb}      total={total} color="#2e7d32" />
              <SourceBar label="AI-anrop"  count={sb.ai}      total={total} color="#0066cc" />
              <SourceBar label="Blockerad" count={sb.blocked}  total={total} color="#c62828" />
            </div>

            <div className="reports-two-col">
              <div className="reports-section">
                <h3 className="reports-section-title">Daglig volym {hasFilter ? "(vald period)" : "(7 dagar)"}</h3>
                <table className="reports-table">
                  <thead><tr><th>Datum</th><th>Konversationer</th></tr></thead>
                  <tbody>
                    {dailyVolume.map(d => (
                      <DailyVolumeRow key={d.date} companyId={companyId} token={token} date={d.date} count={d.count} />
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="reports-section">
                <h3 className="reports-section-title">Top 10 frågor</h3>
                {topQuestions.length === 0
                  ? <p className="reports-empty">Inga frågor än.</p>
                  : (
                    <ol className="reports-top-questions">
                      {topQuestions.map((q, i) => (
                        <TopQuestionRow
                          key={i}
                          companyId={companyId}
                          token={token}
                          question={q.question}
                          count={q.count}
                          fromDate={fromDate}
                          toDate={toDate}
                        />
                      ))}
                    </ol>
                  )}
              </div>
            </div>

            {feedbackList && feedbackList.length > 0 && (
              <div className="reports-section">
                <h3 className="reports-section-title">Feedback ({feedbackList.length})</h3>
                <ol className="reports-top-questions">
                  {feedbackList.map((f, i) => (
                    <FeedbackListRow key={i} {...f} />
                  ))}
                </ol>
              </div>
            )}
            {feedbackList && feedbackList.length === 0 && (
              <div className="reports-section">
                <h3 className="reports-section-title">Feedback</h3>
                <p className="reports-empty">Ingen feedback än.</p>
              </div>
            )}
          </>
        );
      })()}
    </div>
  );
}

export default function ReportsPanel({ token, onSessionExpired }) {
  const [globalData, setGlobalData] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const handleSessionExpired = useEffectEvent(() => onSessionExpired());

  useEffect(() => {
    fetch(`${API_URL}/api/admin/reports/global`, {
      headers: { "X-Admin-Token": token },
    })
      .then(res => {
        if (res.status === 401) { handleSessionExpired(); return null; }
        if (!res.ok) { setError(true); return null; }
        return res.json();
      })
      .then(d => { if (d) setGlobalData(d); })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="reports-panel">
      <div className="companies-header">
        <span className="panel-title">Rapporter</span>
        {globalData && !selectedTenant && (
          <span className="companies-count">{globalData.totalConversations} konversationer totalt</span>
        )}
        {selectedTenant && (
          <span className="companies-count">{selectedTenant.name}</span>
        )}
      </div>

      {loading && <div className="reports-loading">Laddar...</div>}
      {!loading && error && <p className="reports-empty">Kunde inte hämta rapporterna. Försök igen senare.</p>}

      {!loading && globalData && !selectedTenant && (
        <GlobalView
          data={globalData}
          onSelectTenant={(id, name) => setSelectedTenant({ id, name })}
        />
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
