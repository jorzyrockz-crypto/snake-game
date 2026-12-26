import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './hybrid.css';
import './desktop-hud.css';
import './touch-controls.css';
import './styles/hero-spotlight.css';
import './styles/editorial-settings.css';
import './styles/editorial-results.css';
import './styles/editorial-stage-loading.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element is missing.');
createRoot(root).render(<App />);
