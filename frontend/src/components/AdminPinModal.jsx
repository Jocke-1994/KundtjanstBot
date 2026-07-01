import { useState, useRef, useCallback } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";
const PIN_LENGTH = 6;

export default function AdminPinModal({ onSuccess }) {
  const [digits, setDigits] = useState(Array(PIN_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef([]);

  const verify = useCallback(async (pin) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/admin/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (!res.ok) {
        setError("Fel PIN-kod. Försök igen.");
        setDigits(Array(PIN_LENGTH).fill(""));
        setTimeout(() => inputRefs.current[0]?.focus(), 0);
        return;
      }
      const { token } = await res.json();
      localStorage.setItem("admin_token", token);
      onSuccess(token);
    } catch {
      setError("Kunde inte nå servern.");
      setDigits(Array(PIN_LENGTH).fill(""));
    } finally {
      setLoading(false);
    }
  }, [onSuccess]);

  const handleChange = (i, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = digit;
    setDigits(next);
    setError("");

    if (digit) {
      if (i < PIN_LENGTH - 1) {
        inputRefs.current[i + 1]?.focus();
      }
      if (next.every((d) => d !== "")) {
        verify(next.join(""));
      }
    }
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputRefs.current[i - 1]?.focus();
    }
  };

  return (
    <div className="pin-overlay">
      <div className="pin-modal">
        <h2 className="pin-title">Admin</h2>
        <p className="pin-subtitle">Ange 6-siffrig PIN-kod</p>
        <div className="pin-inputs">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputRefs.current[i] = el)}
              className={`pin-input${error ? " pin-input--error" : ""}`}
              type="password"
              inputMode="numeric"
              maxLength={1}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              disabled={loading}
              autoFocus={i === 0}
            />
          ))}
        </div>
        {error && <p className="pin-error">{error}</p>}
        {loading && <p className="pin-loading">Verifierar...</p>}
      </div>
    </div>
  );
}
