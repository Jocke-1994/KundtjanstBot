import { STEP_TYPE } from "../hooks/useDemoRunner";

const SOURCE_LABEL = { kb: "KB", ai: "Claude", blocked: "Blockad" };

export default function AiPanel({ events, demoMode, isWaiting }) {
  const lastAiEvent = events.find((e) => e.source === "ai" && e.revealedSteps?.length > 0);

  return (
    <div className="ai-panel">
      <div className="panel-header">
        <span className="panel-title">AI-aktivitet</span>
      </div>

      {/* Övre halvan — händelseförlopp */}
      <div className="ai-section-label">Händelseförlopp</div>
      <div className="ai-events">
        {events.length === 0 ? (
          <p className="ai-empty">Skicka en fråga för att se vad som händer här.</p>
        ) : (
          events.map((e, i) => (
            <div key={i} className={`ai-event ${e.source === "pending" ? "pending" : e.source}`}>
              <div className="ai-event-header">
                {e.source !== "pending" && (
                  <span className={`ai-badge ${e.source}`}>
                    {SOURCE_LABEL[e.source] ?? e.source}
                  </span>
                )}
                <span className="ai-question">{e.question}</span>
              </div>

              {e.source === "pending" ? (
                <div className="ai-steps">
                  <span className="ai-step ai-step--pending">Behandlar...</span>
                </div>
              ) : (
                <div className="ai-steps">
                  {(e.revealedSteps ?? []).map((step) => (
                    <span key={step} className={`ai-step ${STEP_TYPE[step] ?? ""}`}>
                      {step}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        {demoMode === "manual" && isWaiting && (
          <p className="demo-hint">Tryck Space för nästa steg</p>
        )}
      </div>

      {/* Nedre halvan — AI-detaljer */}
      <div className="ai-section-label ai-section-label--bottom">AI-detaljer</div>
      <div className="ai-details">
        {!lastAiEvent ? (
          <p className="ai-empty">Inget AI-anrop ännu — svar har returnerats från KB.</p>
        ) : (
          <div className="ai-detail-grid">
            <span className="ai-dl">Fråga</span>
            <span className="ai-dv">{lastAiEvent.question}</span>
            <span className="ai-dl">Modell</span>
            <span className="ai-dv">claude-sonnet-4-6</span>
            <span className="ai-dl">Svarstid</span>
            <span className="ai-dv">{lastAiEvent.latencyMs} ms</span>
            <span className="ai-dl">Tokens in</span>
            <span className="ai-dv">{lastAiEvent.tokensIn}</span>
            <span className="ai-dl">Tokens ut</span>
            <span className="ai-dv">{lastAiEvent.tokensOut}</span>
          </div>
        )}
      </div>
    </div>
  );
}
