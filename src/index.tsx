import './index.css';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { APP_NAME } from './config/app';

document.title = APP_NAME;

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(<App />);
}
