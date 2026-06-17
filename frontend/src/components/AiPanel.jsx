export default function AiPanel({ events }) {
  return (
    <div className="ai-panel">
      <div className="panel-header">
        <span className="panel-title">AI-aktivitet</span>
      </div>
      <div className="ai-events">
        {events.length === 0 ? (
          <p className="ai-empty">Skicka en fråga för att se vad som händer här.</p>
        ) : (
          events.map((e, i) => (
            <div key={i} className={`ai-event ${e.fromCache ? "cache" : "ai-call"}`}>
              <div className="ai-event-header">
                <span className="ai-badge">{e.fromCache ? "Cache" : "Claude API"}</span>
                <span className="ai-question">{e.question}</span>
              </div>
              {e.fromCache ? (
                <div className="ai-event-detail">Hittad i cache — AI används inte</div>
              ) : (
                <div className="ai-event-detail">
                  <span>{e.latencyMs} ms</span>
                  <span className="ai-sep">·</span>
                  <span>{e.tokensIn} in / {e.tokensOut} ut tokens</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
