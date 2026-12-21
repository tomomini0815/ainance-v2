import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import '@fontsource/noto-sans-jp/400.css'
import '@fontsource/noto-sans-jp/700.css'
import { tryReloadForChunkError } from './utils/lazyWithRetry'

// デプロイ直後の旧チャンク404による画面真っ白を防止
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  tryReloadForChunkError()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)