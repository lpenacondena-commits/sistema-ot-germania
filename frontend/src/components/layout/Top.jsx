import "../../styles/Top.css"; 

const SEDES = ['Surco', 'San Luis', 'La Molina', 'Ate']

export default function Top(){
    return(
    <header className="topbar">
        <div className="search-box">
          <span className="icon">🔍</span>
          <input type="text" placeholder="Buscar por placa, N° de OT o cliente" />
        </div>

        <div className="topbar-actions">
          <div className="sede-selector">
            <span className="icon">📍</span>
            <label htmlFor="sede">Sede:</label>
            <select id="sede" defaultValue="Surco">
              {SEDES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <button className="icon-btn notification-btn">🔔</button>
          <button className="btn btn-primary">+ Nueva recepción</button>
        </div>
      </header>
    );
}