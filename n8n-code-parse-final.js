// ========================================
// VERSIÓN FINAL - Todas las regex corregidas
// ========================================

const html = $node["Search Licitaciones"].body;

// Función auxiliar para decodificar entidades HTML
function decodeHTML(text) {
  const map = {
    "&#243;": "ó",
    "&#237;": "í",
    "&#225;": "á",
    "&#233;": "é",
    "&#250;": "ú",
    "&#241;": "ñ",
    "&#211;": "Ó",
    "&#201;": "É",
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
  };
  return text.replace(/&#\d+;|&\w+;/g, (m) => map[m] || m);
}

// Regex para capturar bloques completos
const blockRegex =
  /<div class="lic-bloq-wrap[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/g;
const licitaciones = [];

const blocks = html.match(blockRegex) || [];

for (const bloque of blocks) {
  // 1. EXTRAER ID
  let id = "";
  const idMatch = bloque.match(
    /ID Licitación:<\/strong><span[^>]*>\s*([^<]+?)\s*<\/span/,
  );
  if (idMatch) {
    id = idMatch[1].trim();
  }

  // 2. EXTRAER TIPO (2 letras mayúsculas)
  let tipo = "";
  const tipoMatch = bloque.match(/<strong><span>([A-Z]{2})<\/span><\/strong>/);
  if (tipoMatch) {
    tipo = tipoMatch[1];
  }

  // 3. EXTRAER ESTADO
  let estado = "";
  const estadoMatch = bloque.match(/estado-texto">([^<]+)<\/span>/);
  if (estadoMatch) {
    estado = decodeHTML(estadoMatch[1].trim());
  }

  // 4. EXTRAER TITULO (dentro de <h2>)
  let titulo = "";
  const tituloMatch = bloque.match(/<h2[^>]*>([^<]+)<\/h2>/);
  if (tituloMatch) {
    titulo = decodeHTML(tituloMatch[1].trim());
  }

  // 5. EXTRAER DESCRIPCIÓN - Busca <p> con text-weight-light que NO contenga <a>
  let descripcion = "";
  const descFullMatch = bloque.match(
    /<div class="lic-block-body">[\s\S]*?<p class="text-weight-light">([^<]+)<\/p>/,
  );
  if (descFullMatch) {
    descripcion = decodeHTML(descFullMatch[1].trim()).substring(0, 200);
  }

  // 6. EXTRAER MONTO - simplificado: busca TODOS los spans después de "Monto"
  let monto = "";
  const montoStart = bloque.indexOf("Monto");
  if (montoStart !== -1) {
    const montoSection = bloque.substring(
      montoStart,
      bloque.indexOf("Fecha de publicación", montoStart),
    );
    const spanMatches = montoSection.match(/<span[^>]*>([^<]+)<\/span>/g);
    if (spanMatches && spanMatches.length >= 1) {
      const values = spanMatches.map((s) =>
        s.replace(/<span[^>]*>|<\/span>/g, "").trim(),
      );
      monto = values.join(" ").trim();
    }
  }

  // 7. EXTRAER FECHA PUBLICACIÓN - busca <strong> y cierre correcto
  let fechaPublicacion = "";
  const pubMatch = bloque.match(
    /<strong>Fecha de publicaci[óo]n<\/strong><\/p>\s*<span[^>]*>(\d{2}\/\d{2}\/\d{4})/,
  );
  if (pubMatch) {
    fechaPublicacion = pubMatch[1];
  }

  // 8. EXTRAER FECHA CIERRE - busca <strong> y cierre correcto
  let fechaCierre = "";
  const closeMatch = bloque.match(
    /<strong>Fecha de cierre<\/strong><\/p>\s*<span[^>]*>(\d{2}\/\d{2}\/\d{4})/,
  );
  if (closeMatch) {
    fechaCierre = closeMatch[1];
  }

  // 9. EXTRAER COMPRADOR - primer <strong> en el footer
  let comprador = "";
  const compradorMatch = bloque.match(
    /lic-bloq-footer[\s\S]*?<strong>([^<]+)<\/strong>/i,
  );
  if (compradorMatch) {
    comprador = decodeHTML(compradorMatch[1].trim());
  }

  if (id) {
    licitaciones.push({
      id,
      tipo,
      estado,
      titulo,
      descripcion,
      monto,
      fechaPublicacion,
      fechaCierre,
      comprador,
    });
  }
}

// Ordenar por fecha de cierre
licitaciones.sort((a, b) => {
  if (!a.fechaCierre || !b.fechaCierre) return 0;
  const dateA = new Date(a.fechaCierre.split("/").reverse().join("-"));
  const dateB = new Date(b.fechaCierre.split("/").reverse().join("-"));
  return dateA - dateB;
});

return [
  {
    json: {
      totalLicitaciones: licitaciones.length,
      fechaExtraccion: new Date().toISOString(),
      licitaciones: licitaciones,
    },
  },
];
