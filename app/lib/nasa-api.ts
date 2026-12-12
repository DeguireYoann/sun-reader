// Client-safe helpers (formatting, colors). Server fetchers live in ./server/nasa.ts

export function formatEventDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getFlareClass(classType: string): 'low' | 'medium' | 'high' | 'extreme' {
  if (classType.startsWith('X')) return 'extreme';
  if (classType.startsWith('M')) return 'high';
  if (classType.startsWith('C')) return 'medium';
  return 'low';
}

export function getKpIndexLevel(kpIndex: number): 'low' | 'medium' | 'high' | 'extreme' {
  if (kpIndex >= 8) return 'extreme';
  if (kpIndex >= 6) return 'high';
  if (kpIndex >= 4) return 'medium';
  return 'low';
}

export function getNotificationTypeColor(type: string): string {
  switch (type) {
    case 'FLR':
      return 'var(--sun-orange)';
    case 'CME':
      return 'var(--neon-pink)';
    case 'GST':
      return 'var(--neon-violet)';
    case 'SEP':
      return 'var(--sun-yellow)';
    case 'IPS':
      return 'var(--neon-blue)';
    default:
      return 'var(--neon-blue)';
  }
}

export function parseNotificationSummary(body: string): string {
  // Extract first meaningful line from the notification body
  const lines = body.split('\n').filter(line => line.trim());
  if (lines.length > 0) {
    // Remove "## " markdown headers and clean up
    let summary = lines[0].replace(/^##\s*/, '').trim();
    // Limit to 150 chars
    if (summary.length > 150) {
      summary = summary.substring(0, 147) + '...';
    }
    return summary;
  }
  return 'New solar activity notification';
}
