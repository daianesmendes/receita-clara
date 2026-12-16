import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import '../App.css'
import Avaliacao from './Avaliacao'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Avaliacao />
  </StrictMode>,
)
