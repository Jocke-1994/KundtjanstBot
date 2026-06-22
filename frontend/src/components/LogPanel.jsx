import { useState, useEffect, useRef } from "react";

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

export default function LogPanel({ refreshTrigger, token }) {
  const [logs, setLogs] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const fetchLogs = (currentToken) => {
    fetch(`${API_URL}/api/log`, {
      headers: { "X-Admin-Token": currentToken ?? tokenRef.current },
    })
      .then((r) => {
        if (r.status === 401) {
          setSessionExpired(true);
          return Promise.reject("unauthorized");
        }
        setSessionExpired(false);
        return r.ok ? r.json() : Promise.reject("error");
      })
      .then(setLogs)
      .catch(() => {});
  };

  useEffect(() => {
    if (!token) return;
    setSessionExpired(false);
    fetchLogs(token);
    const id = setInterval(() => fetchLogs(), POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [token]);

  useEffect(() => {
    if (!token || refreshTrigger === 0) return;
    fetchLogs(token);
  }, [refreshTrigger, token]);

  const toggle = (id) => setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="log-panel">
      <div className="log-header">
        <span className="log-title">Logg</span>
        <span className="log-count">
          {sessionExpired
            ? "Session utgången — ladda om sidan"
            : `${logs.length} poster`}
        </span>
      </div>
      <div className="log-table-wrap">
        {sessionExpired ? (
          <p className="log-empty log-empty--warn">
            Admin-sessionen har gått ut (backend omstartades). Ladda om sidan och logga in igen.
          </p>
        ) : logs.length === 0 ? (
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
