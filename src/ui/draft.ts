/** What someone is writing. It is kept in memory only, and is gone when the tab closes. */
let draft = '';
export const getDraft = () => draft;
export const setDraft = (text: string) => { draft = text; };
window.addEventListener('beforeunload', (event) => { if (draft.trim()) event.preventDefault(); });
