import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

// Prevent Vite from automatically reloading the page when WebSocket connection drops (e.g. idle timeout, background tab, sleep/wake, reverse proxy)
if (import.meta.hot) {
  import.meta.hot.on("vite:ws:disconnect", () => {
    console.warn("[Vite HMR] WebSocket disconnected. Auto-reload prevented.");
    throw new Error("[Vite HMR] WebSocket disconnected. Auto-reload prevented.");
  });
  import.meta.hot.on("vite:beforeFullReload", () => {
    console.warn("[Vite HMR] Full reload request prevented.");
    throw new Error("[Vite HMR] Full reload request prevented.");
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
   <BrowserRouter>
      <App />
      <Toaster/>
    </BrowserRouter>
  </StrictMode>,
)
