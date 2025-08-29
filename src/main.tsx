import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

import './firebaseConfig'; // Import your firebaseConfig file to initialize Firebase
createRoot(document.getElementById("root")!).render(<App />);
