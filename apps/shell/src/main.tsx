import '@rwd/shared/base.css'
import { applyTheme, createDb } from '@rwd/shared'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './styles.css'

applyTheme()
createRoot(document.getElementById('root')!).render(<StrictMode><App db={createDb()} /></StrictMode>)
