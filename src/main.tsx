import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './site/site.css'
import './site/opening.css'
import './site/fresh.css'
import './site/candles.css'
import './site/devices.css'

createRoot(document.getElementById("root")!).render(<App />);
