const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

// '2026-11-12T00:00:00.000Z' -> '12 Nov 2026'
export function formatearFecha(valor) {
  if (!valor) return '—'
  const texto = String(valor).slice(0, 10) // AAAA-MM-DD (evita desfases de zona horaria)
  const [anio, mes, dia] = texto.split('-').map(Number)
  if (!anio || !mes || !dia) return '—'
  return `${String(dia).padStart(2, '0')} ${MESES[mes - 1]} ${anio}`
}

export function formatearMoneda(numero) {
  const n = Number(numero)
  if (!Number.isFinite(n)) return '—'
  return `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
