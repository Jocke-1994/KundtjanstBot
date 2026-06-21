const MODES = [
  { id: "auto",   label: "Auto" },
  { id: "slow",   label: "Slow" },
  { id: "manual", label: "Manual" },
];

const DELAYS = [
  { value: 2000,  label: "2 sek" },
  { value: 5000,  label: "5 sek" },
  { value: 10000, label: "10 sek" },
];

const SCENARIOS = [
  { id: "kb",      label: "KB-träff" },
  { id: "ai",      label: "AI-träff" },
  { id: "ai_miss", label: "AI-miss" },
  { id: "blocked", label: "Blockad" },
];

export default function DemoModeSelector({ mode, onModeChange, delay, onDelayChange, onSimulate }) {
  return (
    <div className="demo-toolbar">
      <span className="demo-toolbar-label">Demo-läge</span>
      <div className="demo-btns">
        {MODES.map((m) => (
          <button
            key={m.id}
            className={`demo-btn${mode === m.id ? " demo-btn--active" : ""}`}
            onClick={() => onModeChange(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === "slow" && (
        <select
          className="delay-select"
          value={delay}
          onChange={(e) => onDelayChange(Number(e.target.value))}
        >
          {DELAYS.map((d) => (
            <option key={d.value} value={d.value}>{d.label}</option>
          ))}
        </select>
      )}
      <div className="demo-simulate-btns">
        <span className="demo-toolbar-label">Simulera</span>
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            className="demo-btn demo-btn--simulate"
            onClick={() => onSimulate(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
