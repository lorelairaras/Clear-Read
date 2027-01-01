/*
 * Runs before the page is drawn, so that readers who chose dark or their own colors never see a bright flash.
 * It is a separate file because the security policy does not allow scripts written inside the page.
 * src/ui/prefs.ts sets everything again, with all checks, a moment later.
 */
try {
  const saved = JSON.parse(localStorage.getItem('clearread-preferences') ?? '{}');
  const root = document.documentElement;
  if (['system', 'light', 'dark', 'contrast', 'own'].includes(saved.theme)) root.dataset.theme = saved.theme;
  else root.dataset.theme = 'system';
  root.style.setProperty('--own-paper', /^#[0-9a-f]{6}$/.test(saved.ownPaper) ? saved.ownPaper : '#ffffff');
} catch {
  document.documentElement.dataset.theme = 'system';
}
