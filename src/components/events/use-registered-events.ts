"use client";

import { useEffect, useState } from "react";
import { getRegisteredEvents } from "@/lib/event-registration";
import { events } from "@/lib/events-data";

export function useRegisteredEvents(userId: string) {
  const [result, setResult] = useState<{
    userId: string;
    events: { id: string; status: string }[] | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getRegisteredEvents(userId, controller.signal)
      .then(({ events }) => {
        if (!controller.signal.aborted) {
          setResult({ userId, events: Object.entries(events).map(([id, status]) => ({ id, status })) });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ userId, events: null });
      });
    return () => controller.abort();
  }, [userId]);

  return {
    loading: result?.userId !== userId,
    error: result?.userId === userId && result.events === null,
    registrations: result?.userId === userId ? (result.events ?? []).map(({ id, status }) => ({
      id,
      status,
      event: events.find(({ slug }) => slug === id),
    })) : [],
  };
}
