// Runs synchronously in <head>, before the first paint, so the page opens in
// the right theme with no flash and no open animations. Keep it tiny.
(() => {
  const root = document.documentElement;
  root.classList.add('booting');
  try {
    const theme = JSON.parse(localStorage.getItem('countwise:theme'));
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  } catch {}
})();
