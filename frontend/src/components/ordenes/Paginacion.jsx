export default function Paginacion({ pagina, total, porPagina, mostrando, onCambiar }) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
  const ir = (n) => {
    if (n >= 1 && n <= totalPaginas) onCambiar(n)
  }

  return (
    <div className="table-footer">
      <span className="results-count">Mostrando {mostrando} de {total} órdenes</span>

      <div className="pagination">
        <button className="page-btn" onClick={() => ir(pagina - 1)} disabled={pagina === 1}>Anterior</button>

        {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
          <button key={n} className={`page-btn ${pagina === n ? 'active' : ''}`} onClick={() => ir(n)}>
            {n}
          </button>
        ))}

        <button className="page-btn" onClick={() => ir(pagina + 1)} disabled={pagina === totalPaginas}>Siguiente</button>
      </div>
    </div>
  )
}
