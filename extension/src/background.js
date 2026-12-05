import { readSelection } from './lib/selection.js';

const MENU_ID = 'countwise-count-selection';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Count words in “%s”',
    contexts: ['selection'],
  });
  chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab) return;
  openSidePanel(tab); // must be called right away, while the user gesture is active
  sendSelection(tab, info.frameId, info.selectionText);
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== 'count-selection' || !tab) return;
  openSidePanel(tab);
  sendSelection(tab, undefined, '');
});

function openSidePanel(tab) {
  chrome.sidePanel?.open({ windowId: tab.windowId }).catch((err) => console.warn('Countwise: side panel', err));
}

// The selection is read from the page itself because the context menu's
// selectionText drops line breaks. Fall back to it on pages that block scripts.
async function sendSelection(tab, frameId, fallback) {
  let text = '';
  try {
    const target = frameId ? { tabId: tab.id, frameIds: [frameId] } : { tabId: tab.id };
    const [res] = await chrome.scripting.executeScript({ target, func: readSelection });
    text = res?.result ?? '';
  } catch {
    // chrome:// pages, the Web Store, PDFs and similar pages can't be scripted.
  }
  if (!text.trim()) text = fallback ?? '';
  if (!text.trim()) return;
  await chrome.storage.session.set({ incoming: { text, at: Date.now() } });
}
