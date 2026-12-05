import { ESTADOS } from '../../utils/constantes.js'
import { formatearFecha } from '../../utils/formato.js'

export default function TablaOrdenes({ ordenes, cargando, onVer }) {
  return (
    <div className="table-responsive">
      <table>
        <thead>
          <tr>
            <th>N° OT</th>
            <th>PLACA</th>
            <th>VEHÍCULO</th>
            <th>CLIENTE</th>
            <th>SEDE</th>
            <th>ESTADO</th>
            <th>AVANCE</th>
            <th>FECHA ESTIMADA</th>
            <th>ACCIONES</th>
          </tr>
        </thead>

        <tbody>
          {ordenes.map((orden) => {
            const estado = ESTADOS[orden.estado] ?? ESTADOS.emitida
            return (
              <tr key={orden.id}>
                <td className="ot-code">{orden.codigo}</td>
                <td><span className="plate-badge">{orden.placa}</span></td>
                <td>{orden.vehiculo}</td>
                <td>{orden.cliente}</td>
                <td><span className="sede-badge">{orden.sede.replace('Germania ', '')}</span></td>
                <td><span className={`status-pill ${estado.clase}`}>● {estado.texto}</span></td>
                <td>
                  <div className="avance-celda">
                    <span>{orden.avance}%</span>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${orden.avance === 100 ? 'green-fill' : 'orange-fill'}`}
                        style={{ width: `${orden.avance}%` }}
                      ></div>
                    </div>
                  </div>
                </td>
                <td>{formatearFecha(orden.fechaEstimada)}</td>
                <td>
                  <button className="btn-action" title="Ver detalle" onClick={() => onVer(orden)}>👁️</button>
                </td>
              </tr>
            )
          })}

          {!ordenes.length && (
            <tr>
              <td colSpan="9" className="sin-datos">
                {cargando ? 'Cargando órdenes...' : 'No hay órdenes que coincidan con la búsqueda.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
