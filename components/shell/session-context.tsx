"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface SessionAttempt {
  id: string;
  at: string;
  threadId: string;
  contactLabel: string;
  messagePreview: string;
  outcome: "denied" | "failed" | "sent";
  reason: string;
  auditId: string | null;
}

interface SessionContextValue {
  attempts: SessionAttempt[];
  addAttempt: (attempt: SessionAttempt) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Session-only record of attempted WhatsApp sends, shown alongside the preview
 * audit trail. This is intentionally not persisted: the durable audit store is
 * not connected yet, and we never pretend a write was saved.
 */
export function PreviewSessionProvider({ children }: { children: ReactNode }) {
  const [attempts, setAttempts] = useState<SessionAttempt[]>([]);
  const addAttempt = useCallback((attempt: SessionAttempt) => {
    setAttempts((previous) => [attempt, ...previous].slice(0, 25));
  }, []);
  const value = useMemo(() => ({ attempts, addAttempt }), [attempts, addAttempt]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionAttempts(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSessionAttempts must be used inside PreviewSessionProvider");
  }
  return context;
}
