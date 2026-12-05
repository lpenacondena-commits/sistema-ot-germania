import { FILTROS } from '../../utils/constantes.js'

export default function FiltrosEstado({ filtro, onCambiar }) {
  return (
    <div className="filter-tabs">
      {FILTROS.map((f) => (
        <button
          key={f.valor}
          className={`tab ${filtro === f.valor ? 'active' : ''}`}
          onClick={() => onCambiar(f.valor)}
        >
          {f.texto}
        </button>
      ))}
    </div>
  )
}
