import Topbar from '../layout/Topbar.jsx'
import '../../styles/dashboard.css'
import '../../styles/paginas.css'

// Pantalla provisional para los módulos que se completan en la siguiente etapa
export default function EnDesarrollo({ titulo, descripcion, casoDeUso }) {
  return (
    <>
      <Topbar titulo={titulo} />
      <div className="content-body">
        <div className="en-desarrollo">
          <i className="bi bi-tools"></i>
          <h1>{titulo}</h1>
          <p>{descripcion}</p>
          {casoDeUso && <span className="badge badge-warning">{casoDeUso} · en desarrollo</span>}
        </div>
      </div>
    </>
  )
}
