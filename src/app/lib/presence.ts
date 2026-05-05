// Online if last_seen within 30s
export function isOnline(lastSeen: string | null | undefined): boolean {
  if (!lastSeen) return false;
  return Date.now() - new Date(lastSeen).getTime() < 30_000;
}

export function presenceLabel(lastSeen: string | null | undefined): "online" | "offline" {
  return isOnline(lastSeen) ? "online" : "offline";
}
