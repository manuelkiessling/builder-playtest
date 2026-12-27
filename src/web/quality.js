// Pick once, before the first asset request. Landscape phones, iPadOS desktop
// mode and mobile WebKit without a reliable maxTouchPoints all matter here.
export function compactDisplay({ userAgent, maxTouchPoints }, screen, quality) {
  return (
    quality === "lite" ||
    /iPhone|iPad|iPod|Android/i.test(userAgent) ||
    (maxTouchPoints > 1 &&
      (/Macintosh/i.test(userAgent) ||
        Math.min(screen.width, screen.height) <= 820))
  );
}
