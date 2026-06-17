const STEPS = {
  kb:      ["Validering: OK", "KB-sökning: Träff hittad", "Svar returnerat från KB"],
  ai:      ["Validering: OK", "KB-sökning: Ingen träff", "Skickad till Claude API", "Svar sparat i KB"],
  blocked: ["Validering: Nekad"],
};

const STEP_TYPE = {
  "Validering: OK":                "ok",
  "Validering: Nekad":             "blocked",
  "KB-sökning: Träff hittad":      "kb",
  "KB-sökning: Ingen träff":       "miss",
  "Skickad till Claude API":       "ai",
  "Svar returnerat från KB":       "ok",
  "Svar sparat i KB":              "ok",
};

export default function AiPanel({ events }) {
  const lastAiEvent = events.find((e) => e.source === "ai");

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
            <div key={i} className={`ai-event ${e.source}`}>
              <div className="ai-event-header">
                <span className={`ai-badge ${e.source}`}>
                  {e.source === "kb" ? "KB" : e.source === "ai" ? "Claude" : "Blockad"}
                </span>
                <span className="ai-question">{e.question}</span>
              </div>
              <div className="ai-steps">
                {(STEPS[e.source] ?? []).map((step) => (
                  <span key={step} className={`ai-step ${STEP_TYPE[step] ?? ""}`}>
                    {step}
                  </span>
                ))}
              </div>
            </div>
          ))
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
