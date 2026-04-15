// ========================================
// CODE NODE: COMPARAR E IDENTIFICAR NUEVAS
// Para n8n - Ejecutar después del Parse
// ========================================

// Recibe: JSON del parser con todas las licitaciones
const nuevas = $node["Parse Licitaciones"].json.licitaciones || [];

// Si es la primera ejecución, retorna todas como "nuevas"
// Luego se guardan en DB para próximas comparaciones
const licNuevas = nuevas.map((lic) => ({
  ...lic,
  esNueva: true,
  marcaCaptura: new Date().toISOString(),
}));

return [
  {
    json: {
      totalNuevas: licNuevas.length,
      totalAntiguas: nuevas.length - licNuevas.length,
      licitaciones: licNuevas,
      timestamp: new Date().toISOString(),
      debeEnviar: licNuevas.length > 0,
    },
  },
];

// NOTA: La lógica siguiente solo se activa DESPUÉS de guardar
// Si tienes datos en DB, descomentar la siguiente sección:

/*
// Obtener IDs guardados (del nodo SQL anterior)
const guardadas = $node["Consultar DB"].json || [];
const idsGuardados = new Set(guardadas.map(l => l.id));

// Filtrar solo nuevas
const licNuevas = nuevas.filter(l => !idsGuardados.has(l.id));

return [
  {
    json: {
      totalNuevas: licNuevas.length,
      totalAntiguas: nuevas.length - licNuevas.length,
      licitaciones: licNuevas,
      timestamp: new Date().toISOString(),
      debeEnviar: licNuevas.length > 0
    }
  }
];
*/
