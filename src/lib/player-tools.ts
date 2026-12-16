const PLAYER_NAME = /^[a-zA-Z0-9_]{1,24}$/;

export function extractBloxdName(input: string): string | null {
  const value = input.trim();
  if (PLAYER_NAME.test(value)) return value;

  try {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    if (!/(^|\.)bloxd\.io$/i.test(url.hostname)) return null;
    const match = url.pathname.match(/^\/player\/([^/]+)\/?$/i);
    const name = match?.[1] ? decodeURIComponent(match[1]) : "";
    return PLAYER_NAME.test(name) ? name : null;
  } catch {
    return null;
  }
}
