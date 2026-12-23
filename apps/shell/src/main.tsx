import '@rwd/shared/base.css'
import { applyTheme, createDb } from '@rwd/shared'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './styles.css'
import { watch } from './versions.ts'

applyTheme()
watch('shell', '/index.html')
createRoot(document.getElementById('root')!).render(<StrictMode><App db={createDb()} /></StrictMode>)
