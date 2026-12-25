import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './hybrid.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element is missing.');
createRoot(root).render(<App />);
