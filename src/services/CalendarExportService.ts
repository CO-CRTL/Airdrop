export interface CalendarEvent {
  title: string;
  description?: string;
  location?: string;
  start: Date; // UTC
  end: Date;   // UTC
}

function formatDateUTC(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

export function generateIcs(event: CalendarEvent): string {
  const dtStart = formatDateUTC(event.start);
  const dtEnd = formatDateUTC(event.end);
  const uid = `${Date.now()}@coins-online.app`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Coins Online//Calendar Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStart}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${(event.title || '').replace(/\n/g, ' ')}`,
    event.description ? `DESCRIPTION:${event.description.replace(/\n/g, '\\n')}` : '',
    event.location ? `LOCATION:${event.location.replace(/\n/g, ' ')}` : '',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean);
  return lines.join('\r\n');
}

export function buildGoogleCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    details: event.description || '',
    location: event.location || '',
    dates: `${formatDateUTC(event.start)}/${formatDateUTC(event.end)}`
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildOutlookCalendarUrl(event: CalendarEvent, business = false): string {
  // Outlook Web (consumer): outlook.live.com; Business/Office 365: outlook.office.com
  const base = business ? 'https://outlook.office.com' : 'https://outlook.live.com';
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    startdt: event.start.toISOString(),
    enddt: event.end.toISOString(),
    subject: event.title,
    body: event.description || '',
    location: event.location || ''
  });
  return `${base}/calendar/0/deeplink/compose?${params.toString()}`;
}


