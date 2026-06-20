import { useState, useRef, useCallback } from "react";

export const STEPS = {
  kb:      ["Validering: OK", "KB-sökning: Träff hittad", "Svar returnerat från KB"],
  ai:      ["Validering: OK", "KB-sökning: Ingen träff", "Skickad till Claude API", "Svar sparat i KB"],
  blocked: ["Validering: Nekad"],
};

export const STEP_TYPE = {
  "Validering: OK":             "ok",
  "Validering: Nekad":          "blocked",
  "KB-sökning: Träff hittad":   "kb",
  "KB-sökning: Ingen träff":    "miss",
  "Skickad till Claude API":    "ai",
  "Svar returnerat från KB":    "ok",
  "Svar sparat i KB":           "ok",
};

export function useDemoRunner({ mode, delayMs }) {
  const [revealedSteps, setRevealedSteps] = useState([]);
  const [isWaiting, setIsWaiting] = useState(false);

  const queueRef = useRef([]);
  const onCompleteRef = useRef(null);
  const timerRef = useRef(null);
  const manualResolveRef = useRef(null);

  const revealNext = useCallback(() => {
    if (queueRef.current.length === 0) {
      setIsWaiting(false);
      onCompleteRef.current?.();
      onCompleteRef.current = null;
      return;
    }

    const step = queueRef.current.shift();
    setRevealedSteps((prev) => [...prev, step]);

    if (queueRef.current.length === 0) {
      setIsWaiting(false);
      onCompleteRef.current?.();
      onCompleteRef.current = null;
    } else if (mode === "manual") {
      setIsWaiting(true);
      manualResolveRef.current = revealNext;
    } else {
      const delay = mode === "slow" ? delayMs : 150;
      timerRef.current = setTimeout(revealNext, delay);
    }
  }, [mode, delayMs]);

  const startQueue = useCallback((steps, onComplete) => {
    clearTimeout(timerRef.current);
    manualResolveRef.current = null;
    queueRef.current = [...steps];
    onCompleteRef.current = onComplete;
    setRevealedSteps([]);
    setIsWaiting(false);

    if (steps.length === 0) {
      onComplete?.();
      return;
    }

    if (mode === "manual") {
      const step = queueRef.current.shift();
      setRevealedSteps([step]);
      if (queueRef.current.length === 0) {
        onComplete?.();
        onCompleteRef.current = null;
      } else {
        setIsWaiting(true);
        manualResolveRef.current = revealNext;
      }
    } else {
      const delay = mode === "slow" ? delayMs : 150;
      timerRef.current = setTimeout(revealNext, delay);
      const first = queueRef.current.shift();
      setRevealedSteps([first]);
    }
  }, [mode, delayMs, revealNext]);

  const advance = useCallback(() => {
    if (mode !== "manual" || !manualResolveRef.current) return;
    const fn = manualResolveRef.current;
    manualResolveRef.current = null;
    setIsWaiting(false);
    fn();
  }, [mode]);

  const reset = useCallback(() => {
    clearTimeout(timerRef.current);
    manualResolveRef.current = null;
    queueRef.current = [];
    onCompleteRef.current = null;
    setRevealedSteps([]);
    setIsWaiting(false);
  }, []);

  return { revealedSteps, isWaiting, startQueue, advance, reset };
}
