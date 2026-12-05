import { USAR_MOCK } from '../../services/api.js'

// Barra superior para las pantallas internas. Los botones se pasan como children.
export default function Topbar({ titulo, children }) {
  return (
    <header className="topbar">
      <h2 className="topbar-titulo">{titulo}</h2>
      <div className="topbar-actions">
        {USAR_MOCK && <span className="demo-badge">Modo demostración</span>}
        {children}
      </div>
    </header>
  )
}
