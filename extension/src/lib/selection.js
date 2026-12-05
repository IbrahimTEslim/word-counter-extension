// Runs inside the web page via chrome.scripting.executeScript, so it must be
// self-contained (no imports, no outer variables).
export function readSelection() {
  const el = document.activeElement;
  const isTextField =
    el &&
    (el.tagName === 'TEXTAREA' ||
      (el.tagName === 'INPUT' && /^(text|search|url|email)$/i.test(el.type || 'text')));
  if (isTextField && typeof el.selectionStart === 'number' && el.selectionEnd > el.selectionStart) {
    return el.value.slice(el.selectionStart, el.selectionEnd);
  }
  return String(window.getSelection?.() ?? '');
}
