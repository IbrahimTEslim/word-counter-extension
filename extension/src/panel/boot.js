// Runs synchronously in <head>, before the first paint, so the popup opens at
// its final size and in the right theme without flicker. Keep it tiny.
(() => {
  const root = document.documentElement;
  let isPopup = false;
  try {
    isPopup = !!globalThis.chrome?.extension?.getViews?.({ type: 'popup' })?.includes(window);
  } catch {}
  root.classList.add(isPopup ? 'view-popup' : 'view-side', 'booting');
  try {
    const theme = JSON.parse(localStorage.getItem('countwise:theme'));
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  } catch {}
})();
