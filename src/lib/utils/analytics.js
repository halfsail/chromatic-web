import { dev } from "$app/environment";

// Send a game event to the Google Analytics tag in app.html. Skipped in
// development so testing doesn't count as play, and does nothing if the tag
// was blocked or hasn't loaded.
export function track(name, params) {
  if (dev) return console.debug("[analytics]", name, params);
  window.gtag?.("event", name, params);
}
