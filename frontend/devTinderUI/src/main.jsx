import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

try { window.localStorage.removeItem("token"); } catch { /* Legacy storage can be unavailable. */ }\n\ncreateRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

\n\n