/**
 * Scraper de Mercado Público de Chile
 * Compatible con n8n (nodo Code con fetch)
 */

/**
 * Obtiene licitaciones de Mercado Público
 */
async function obtenerLicitaciones(options = {}) {
  const {
    rubros = ["81111500", "81111600"],
    pagina = 0,
    registrosPorPagina = 10,
  } = options;

  const url = "https://www.mercadopublico.cl/BuscarLicitacion/Home/Buscar";

  const headers = {
    "Content-Type": "application/json; charset=UTF-8",
    "X-Requested-With": "XMLHttpRequest",
    "User-Agent":
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
    Referer:
      "https://www.mercadopublico.cl/BuscarLicitacion?IsFirstTableDesign=True",
    Accept: "*/*",
    "Accept-Language": "es-419,es;q=0.9",
    Origin: "https://www.mercadopublico.cl",
  };

  try {
    // Paso 1: GET inicial para obtener cookies
    console.log("📥 Obteniendo cookies iniciales...");
    await fetch(
      "https://www.mercadopublico.cl/BuscarLicitacion?IsFirstTableDesign=True",
      {
        method: "GET",
        headers: headers,
      },
    );

    // Paso 2: Calcula fechas (últimos 180 días)
    const fechaFin = new Date();
    const fechaInicio = new Date(
      fechaFin.getTime() - 180 * 24 * 60 * 60 * 1000,
    );

    const payload = {
      textoBusqueda: "",
      idEstado: "-1",
      codigoRegion: "-1",
      idTipoLicitacion: "-1",
      fechaInicio: fechaInicio.toISOString(),
      fechaFin: fechaFin.toISOString(),
      registrosPorPagina: registrosPorPagina.toString(),
      idTipoFecha: [],
      idOrden: "3", // Últimas publicadas
      compradores: [],
      garantias: null,
      rubros: rubros,
      proveedores: [],
      montoEstimadoTipo: [0],
      esPublicoMontoEstimado: null,
      pagina: pagina,
    };

    // Paso 3: POST para buscar licitaciones
    console.log("📤 Enviando búsqueda...");

    const response = await fetch(url, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(payload),
    });

    const html = await response.text();

    console.log(`✓ Status: ${response.status}`);
    console.log(`✓ Content-Type: ${response.headers.get("content-type")}`);

    return {
      status: response.status,
      html: html,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error(`✗ Error: ${error.message}`);
    return {
      status: "error",
      error: error.message,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Ejecutor principal
 */
async function main() {
  console.log("🔍 Iniciando scraper de Mercado Público Chile...\n");

  const resultado = await obtenerLicitaciones({
    rubros: ["81111500", "81111600"],
    pagina: 0,
    registrosPorPagina: 10,
  });

  // Imprime resultado como JSON para capturarlo en n8n
  console.log("\n📊 Resultado:");
  console.log(JSON.stringify(resultado, null, 2));
}

// Ejecutar si se llama directamente
if (require.main === module) {
  main().catch(console.error);
}

// Para usar en n8n (nodo Code - JavaScript):
// Retorna un array de items en formato JSON
async function buscarEnN8N() {
  try {
    // GET inicial para obtener cookies
    await $http.get(
      "https://www.mercadopublico.cl/BuscarLicitacion?IsFirstTableDesign=True",
    );

    // Calcula fechas (últimos 180 días)
    const fechaFin = new Date();
    const fechaInicio = new Date(
      fechaFin.getTime() - 180 * 24 * 60 * 60 * 1000,
    );

    const payload = {
      textoBusqueda: "",
      idEstado: "-1",
      codigoRegion: "-1",
      idTipoLicitacion: "-1",
      fechaInicio: fechaInicio.toISOString(),
      fechaFin: fechaFin.toISOString(),
      registrosPorPagina: "10",
      idTipoFecha: [],
      idOrden: "3",
      compradores: [],
      garantias: null,
      rubros: ["81111500", "81111600"],
      proveedores: [],
      montoEstimadoTipo: [0],
      esPublicoMontoEstimado: null,
      pagina: 0,
    };

    // POST búsqueda
    const response = await $http.post(
      "https://www.mercadopublico.cl/BuscarLicitacion/Home/Buscar",
      payload,
      {
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
          Referer:
            "https://www.mercadopublico.cl/BuscarLicitacion?IsFirstTableDesign=True",
          Accept: "*/*",
          "Accept-Language": "es-419,es;q=0.9",
          Origin: "https://www.mercadopublico.cl",
        },
      },
    );

    return [
      {
        json: {
          status: response.status || 200,
          htmlLength: response.body ? response.body.length : 0,
          html: response.body || "",
          timestamp: new Date().toISOString(),
        },
      },
    ];
  } catch (error) {
    return [
      {
        json: {
          error: error.message,
          timestamp: new Date().toISOString(),
        },
      },
    ];
  }
}

return await buscarEnN8N();

// Exportar función para uso en módulos
module.exports = { obtenerLicitaciones };
