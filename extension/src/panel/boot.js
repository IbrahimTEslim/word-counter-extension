// Runs synchronously in <head>, before the first paint, so the page opens in
// the right theme with no flash and no open animations. Keep it tiny.
(() => {
  const root = document.documentElement;
  root.classList.add('booting');
  // Safety net: never leave the page hidden if the main script fails to start.
  setTimeout(() => root.classList.remove('booting'), 1500);
  try {
    const theme = JSON.parse(localStorage.getItem('countwise:theme'));
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  } catch {}
})();
