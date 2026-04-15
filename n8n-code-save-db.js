// ========================================
// CODE NODE: GUARDAR NUEVAS EN SQLITE
// Para n8n - Ejecutar DESPUÉS de enviar email
// ========================================

// Recibe: licitaciones que se acaban de enviar
const licNuevas = $node["Comparar"].json.licitaciones || [];

// Preparar datos para INSERT en SQLite
const registrosInsert = licNuevas.map((lic) => ({
  id: lic.id,
  titulo: lic.titulo,
  json_data: JSON.stringify(lic),
  fecha_captura: new Date().toISOString(),
  estado: "enviada",
}));

return [
  {
    json: {
      totalGuardar: registrosInsert.length,
      registros: registrosInsert,
      mensaje: `${registrosInsert.length} nuevas licitaciones guardadas en DB`,
      timestamp: new Date().toISOString(),
    },
  },
];

// Ejemplo de lo que se guarda en cada fila:
// {
//   id: "1605-23-LP26",
//   titulo: "LP-4609 Servicio de Ciberinteligencia...",
//   json_data: "{\"id\":\"1605-23-LP26\",\"tipo\":\"LP\",...}",
//   fecha_captura: "2026-04-14T21:22:21.388Z",
//   estado: "enviada"
// }
