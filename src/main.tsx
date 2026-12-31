import '@fontsource-variable/source-serif-4/index.css';
import '@fontsource-variable/atkinson-hyperlegible-next/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { applyPrefs, getPrefs } from './ui/prefs';
import './styles.css';

applyPrefs(getPrefs());
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
