import { useState, useEffect, useEffectEvent } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";
const POLL_INTERVAL_MS = 5000;

const SOURCE_LABEL = { kb: "KB", ai: "Claude", blocked: "Blockad" };

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function truncate(str, n) {
  return str.length > n ? str.slice(0, n) + "…" : str;
}

export default function LogPanel({ refreshTrigger, token, onSessionExpired }) {
  const [logs, setLogs] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  // Effekt-händelse: läser alltid senaste token och onSessionExpired, utan att
  // pollningen behöver startas om när föräldern renderar om.
  const fetchLogs = useEffectEvent(() => {
    fetch(`${API_URL}/api/log`, {
      headers: { "X-Admin-Token": token },
    })
      .then((r) => {
        if (r.status === 401) {
          onSessionExpired?.();
          return Promise.reject("unauthorized");
        }
        return r.ok ? r.json() : Promise.reject("error");
      })
      .then(setLogs)
      .catch(() => {});
  });

  useEffect(() => {
    if (!token) return;
    fetchLogs();
    const id = setInterval(() => fetchLogs(), POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [token]);

  useEffect(() => {
    if (!token || refreshTrigger === 0) return;
    fetchLogs();
  }, [refreshTrigger, token]);

  const toggle = (id) => setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="log-panel">
      <div className="log-header">
        <span className="log-title">Logg</span>
        <span className="log-count">{logs.length} poster</span>
      </div>
      <div className="log-table-wrap">
        {logs.length === 0 ? (
          <p className="log-empty">Inga loggposter ännu — skicka en fråga.</p>
        ) : (
          <table className="log-table">
            <thead>
              <tr>
                <th>Tid</th>
                <th>Fråga</th>
                <th>Källa</th>
                <th>Svarstid</th>
                <th>Tokens in / ut</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <>
                  <tr
                    key={log.id}
                    className={`log-row${expandedId === log.id ? " log-row--open" : ""}`}
                    onClick={() => toggle(log.id)}
                  >
                    <td className="log-time">{formatTime(log.timestamp)}</td>
                    <td className="log-question" title={log.question}>{truncate(log.question, 60)}</td>
                    <td>
                      <span className={`log-badge log-badge--${log.source}`}>
                        {SOURCE_LABEL[log.source] ?? log.source}
                      </span>
                    </td>
                    <td className="log-meta">{log.latencyMs != null ? `${log.latencyMs} ms` : "—"}</td>
                    <td className="log-meta">
                      {log.tokensIn != null ? `${log.tokensIn} / ${log.tokensOut}` : "—"}
                    </td>
                  </tr>
                  {expandedId === log.id && (
                    <tr key={`${log.id}-detail`} className="log-detail-row">
                      <td colSpan={5}>
                        <div className="log-detail">
                          <div className="log-detail-block">
                            <span className="log-detail-label">Fråga</span>
                            <p className="log-detail-text">{log.question}</p>
                          </div>
                          <div className="log-detail-block">
                            <span className="log-detail-label">Svar</span>
                            <p className="log-detail-text">{log.answer}</p>
                          </div>
                          {log.feedback && (
                            <div className="log-detail-block">
                              <span className="log-detail-label">Feedback</span>
                              <p className="log-detail-text">
                                {log.feedback.isPositive ? "👍 Positiv" : "👎 Negativ"}
                                {log.feedback.comment && ` — "${log.feedback.comment}"`}
                              </p>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
