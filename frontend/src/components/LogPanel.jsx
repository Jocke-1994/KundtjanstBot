import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";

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

  useEffect(() => {
    if (!token) return;
    fetch(`${API_URL}/api/log`, {
      headers: { "X-Admin-Token": token },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then(setLogs)
      .catch(() => {});
  }, [refreshTrigger, token]);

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
                <tr key={log.id}>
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
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
