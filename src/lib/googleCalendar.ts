import { Capacitor } from '@capacitor/core';

export const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const GCAL_EVENTS_ENDPOINT =
  'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export interface ScheduledSession {
  id: string;
  title: string;
  date: Date;
  learnHref?: string;
}

export interface GoogleCalendarEventPayload {
  summary: string;
  description: string;
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  reminders: {
    useDefault: boolean;
    overrides: { method: 'popup'; minutes: number }[];
  };
}

export type CalendarAuthErrorReason =
  | 'not_configured'
  | 'unsupported_platform'
  | 'offline'
  | 'script_load_failed'
  | 'permission_denied'
  | 'popup_closed'
  | 'popup_blocked'
  | 'unknown';

export type CalendarPermissionResult =
  | { ok: true; accessToken: string; expiresIn?: number }
  | { ok: false; reason: CalendarAuthErrorReason; message?: string };

export interface CalendarSyncResult {
  ok: boolean;
  createdCount: number;
  failedCount: number;
  eventLinks: string[];
  errorReason?: 'offline' | 'unauthorized' | 'api_error';
  errorMessage?: string;
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
  scope?: string;
}

interface GisError {
  type?: string;
  message?: string;
}

interface GisWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          callback: (resp: GisTokenResponse) => void;
          error_callback?: (err: GisError) => void;
        }) => {
          requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
        };
      };
    };
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats a local Date into RFC3339 with its numeric timezone offset (e.g. 2026-12-10T20:00:00+06:00).
 */
export function formatLocalRfc3339(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const mins = pad2(date.getMinutes());
  const secs = pad2(date.getSeconds());

  // getTimezoneOffset returns minutes behind UTC (e.g. -360 for UTC+6)
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absOffset = Math.abs(offsetMinutes);
  const offHours = pad2(Math.floor(absOffset / 60));
  const offMins = pad2(absOffset % 60);

  return `${year}-${month}-${day}T${hours}:${mins}:${secs}${sign}${offHours}:${offMins}`;
}

/**
 * Parses a "HH:mm" time string onto the given local calendar date and returns [start, end].
 */
export function computeSessionWindow(
  date: Date,
  time: string,
  durationMinutes: number
): { start: Date; end: Date } {
  const [rawHour, rawMin] = time.split(':').map((v) => parseInt(v, 10));
  const hour = Number.isFinite(rawHour) ? rawHour : 20;
  const min = Number.isFinite(rawMin) ? rawMin : 0;
  const safeDuration = Number.isFinite(durationMinutes) && durationMinutes > 0 ? durationMinutes : 20;

  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, min, 0, 0);
  const end = new Date(start.getTime() + safeDuration * 60_000);
  return { start, end };
}

/**
 * Builds a Google Calendar API v3 event payload matching schedule date, time, duration, and 10m reminder.
 */
export function buildCalendarEventPayload(
  session: ScheduledSession,
  planName: string,
  time: string,
  durationMinutes: number,
  options?: { timeZone?: string; siteOrigin?: string }
): GoogleCalendarEventPayload {
  const { start, end } = computeSessionWindow(session.date, time, durationMinutes);
  const resolvedTz =
    options?.timeZone ||
    (typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      : 'UTC');

  const safePlan = planName.trim() || 'MLTheta Study Plan';
  const origin = options?.siteOrigin ?? '';
  const linkLine = session.learnHref
    ? `\nLesson: ${origin}${session.learnHref}`
    : '';

  return {
    summary: `${safePlan}: ${session.title}`,
    description: `MLTheta study session: ${session.title} (${durationMinutes} min)${linkLine}`,
    start: {
      dateTime: formatLocalRfc3339(start),
      timeZone: resolvedTz,
    },
    end: {
      dateTime: formatLocalRfc3339(end),
      timeZone: resolvedTz,
    },
    reminders: {
      useDefault: false,
      overrides: [{ method: 'popup', minutes: 10 }],
    },
  };
}

/**
 * Builds an RFC5545 .ics calendar file string for the scheduled sessions.
 */
export function buildIcsCalendar(
  sessions: ScheduledSession[],
  planName: string,
  time: string,
  durationMinutes: number
): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const tm = `${time.replace(':', '')}00`;
  const safePlan = planName.trim() || 'MLTheta Study Plan';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MLTheta//Study Plan//EN',
    'CALSCALE:GREGORIAN',
  ];

  sessions.forEach((item, i) => {
    const ds = `${item.date.getFullYear()}${pad2(item.date.getMonth() + 1)}${pad2(item.date.getDate())}T${tm}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:mltheta-${Date.now()}-${i}@mltheta`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ds}`,
      `DURATION:PT${durationMinutes}M`,
      `SUMMARY:${safePlan}: ${item.title}`,
      `DESCRIPTION:Study session: ${item.title}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT10M',
      'ACTION:DISPLAY',
      'DESCRIPTION:Study time',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

let gisLoadPromise: Promise<boolean> | null = null;

function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  const w = window as GisWindow;
  if (w.google?.accounts?.oauth2) return Promise.resolve(true);
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean((window as GisWindow).google?.accounts?.oauth2)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean((window as GisWindow).google?.accounts?.oauth2));
    script.onerror = () => {
      gisLoadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export function getGoogleClientId(): string {
  return (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '').trim();
}

/**
 * Requests an incremental OAuth2 access token with Google Calendar event write scope.
 */
export async function requestCalendarAccessToken(options?: {
  prompt?: string;
}): Promise<CalendarPermissionResult> {
  if (typeof window === 'undefined') {
    return { ok: false, reason: 'unsupported_platform' };
  }
  if (Capacitor.isNativePlatform()) {
    return { ok: false, reason: 'unsupported_platform' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, reason: 'offline' };
  }

  const clientId = getGoogleClientId();
  if (!clientId) {
    return { ok: false, reason: 'not_configured' };
  }

  const loaded = await loadGoogleIdentityScript();
  const oauth2 = (window as GisWindow).google?.accounts?.oauth2;
  if (!loaded || !oauth2) {
    return { ok: false, reason: 'script_load_failed' };
  }

  return new Promise<CalendarPermissionResult>((resolve) => {
    let settled = false;
    const finish = (result: CalendarPermissionResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: GOOGLE_CALENDAR_SCOPE,
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            const err = resp.error ?? '';
            finish({
              ok: false,
              reason: err === 'access_denied' ? 'permission_denied' : 'unknown',
              message: resp.error_description || resp.error,
            });
            return;
          }
          finish({
            ok: true,
            accessToken: resp.access_token,
            expiresIn: resp.expires_in,
          });
        },
        error_callback: (err) => {
          if (err.type === 'popup_closed') {
            finish({ ok: false, reason: 'popup_closed', message: err.message });
          } else if (err.type === 'popup_failed_to_open') {
            finish({ ok: false, reason: 'popup_blocked', message: err.message });
          } else {
            finish({ ok: false, reason: 'unknown', message: err.message });
          }
        },
      });

      tokenClient.requestAccessToken({ prompt: options?.prompt ?? 'consent' });
    } catch (err) {
      finish({
        ok: false,
        reason: 'unknown',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  });
}

/**
 * Inserts scheduled study sessions into the user's primary Google Calendar.
 */
export async function syncScheduleToGoogleCalendar(params: {
  accessToken: string;
  sessions: ScheduledSession[];
  planName: string;
  time: string;
  durationMinutes: number;
  onProgress?: (completed: number, total: number) => void;
}): Promise<CalendarSyncResult> {
  const { accessToken, sessions, planName, time, durationMinutes, onProgress } = params;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      createdCount: 0,
      failedCount: sessions.length,
      eventLinks: [],
      errorReason: 'offline',
    };
  }

  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const eventLinks: string[] = [];
  let createdCount = 0;
  let failedCount = 0;

  for (let i = 0; i < sessions.length; i++) {
    const payload = buildCalendarEventPayload(
      sessions[i],
      planName,
      time,
      durationMinutes,
      { siteOrigin }
    );

    try {
      const res = await fetch(GCAL_EVENTS_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          createdCount,
          failedCount: sessions.length - createdCount,
          eventLinks,
          errorReason: 'unauthorized',
          errorMessage: `Google Calendar authorization rejected (HTTP ${res.status}).`,
        };
      }

      if (!res.ok) {
        failedCount++;
      } else {
        const data = (await res.json()) as { htmlLink?: string };
        createdCount++;
        if (data.htmlLink) eventLinks.push(data.htmlLink);
      }
    } catch {
      failedCount++;
    }

    onProgress?.(i + 1, sessions.length);
  }

  return {
    ok: failedCount === 0 && createdCount === sessions.length,
    createdCount,
    failedCount,
    eventLinks,
    errorReason: failedCount > 0 ? 'api_error' : undefined,
  };
}
