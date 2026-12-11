/**
 * Format seconds as MM:SS:FF timecode for the custom video player.
 * @param seconds - Current time in seconds
 * @param fps - Frames per second (default 30)
 * @returns Formatted timecode string like "01:23:15"
 */
export function formatTimecode(seconds: number, fps = 30): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00:00";
  const totalFrames = Math.floor(seconds * fps);
  const frames = totalFrames % fps;
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${pad(mins)}:${pad(secs)}:${pad(frames)}`;
}

/**
 * Format seconds as MM:SS (without frames) for duration display.
 * @param seconds - Duration in seconds
 * @returns Formatted duration string like "01:23"
 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Calculate total frame count from duration and fps.
 * @param seconds - Duration in seconds
 * @param fps - Frames per second (default 30)
 * @returns Total frame count as a formatted string
 */
export function formatFrameCount(seconds: number, fps = 30): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0";
  return String(Math.floor(seconds * fps));
}

/**
 * Parse fps from a format spec string like "1080x1350 · 30 fps · 35s".
 * Returns the fps value or null if not found.
 */
export function parseFpsFromFormat(format: string | undefined): number | null {
  if (!format) return null;
  const match = /(\d+)\s*fps/i.exec(format);
  return match && match[1] ? parseInt(match[1], 10) : null;
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}
