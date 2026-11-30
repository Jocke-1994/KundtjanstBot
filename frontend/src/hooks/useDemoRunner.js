import { useState, useRef, useCallback } from "react";

export const STEG_BESOKARE  = "Besökaren skickar meddelande.";
export const STEG_VAL_CHECK = "Validering — Systemet kontrollerar meddelandet för skydd mot innehåll, längd och prompt injection.";
export const STEG_VAL_OK    = "Validering — OK.";
export const STEG_VAL_NEJ   = "Validering — Blockerat.";
export const STEG_KB_SOK    = "Kunskapsbank — Söker i kunskapsbank för svar.";
export const STEG_KB_TRAFF  = "Kunskapsbank — Träff hittades, skickar svar till besökaren.";
export const STEG_KB_MISS   = "Kunskapsbank — Träff hittades inte.";
export const STEG_AI_SOK    = "AI — Skannar exempelföretag.se för svar.";
export const STEG_AI_SVAR   = "AI — Hittade svar, sparar i KB, skickar svar till besökaren.";
export const STEG_AI_MISS   = "AI — Hittade inte svar, skickar svar till besökaren.";

export const STEPS = {
  kb:      [STEG_BESOKARE, STEG_VAL_CHECK, STEG_VAL_OK, STEG_KB_SOK, STEG_KB_TRAFF],
  ai:      [STEG_BESOKARE, STEG_VAL_CHECK, STEG_VAL_OK, STEG_KB_SOK, STEG_KB_MISS, STEG_AI_SOK, STEG_AI_SVAR],
  ai_miss: [STEG_BESOKARE, STEG_VAL_CHECK, STEG_VAL_OK, STEG_KB_SOK, STEG_KB_MISS, STEG_AI_SOK, STEG_AI_MISS],
  blocked: [STEG_BESOKARE, STEG_VAL_CHECK, STEG_VAL_NEJ],
};

export const STEP_TYPE = {
  [STEG_BESOKARE]:  "info",
  [STEG_VAL_CHECK]: "info",
  [STEG_VAL_OK]:    "ok",
  [STEG_VAL_NEJ]:   "blocked",
  [STEG_KB_SOK]:    "info",
  [STEG_KB_TRAFF]:  "kb",
  [STEG_KB_MISS]:   "miss",
  [STEG_AI_SOK]:    "ai",
  [STEG_AI_SVAR]:   "ok",
  [STEG_AI_MISS]:   "miss",
};

export function useDemoRunner({ mode, delayMs }) {
  const [revealedSteps, setRevealedSteps] = useState([]);
  const [isWaiting, setIsWaiting] = useState(false);

  const queueRef = useRef([]);
  const onCompleteRef = useRef(null);
  const timerRef = useRef(null);
  const manualResolveRef = useRef(null);

  const revealNext = useCallback(function reveal() {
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
      manualResolveRef.current = reveal;
    } else {
      const delay = mode === "slow" ? delayMs : 150;
      timerRef.current = setTimeout(reveal, delay);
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
