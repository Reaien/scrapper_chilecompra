# 🚀 Workflow n8n con Datatable - Paso a Paso

## ⚠️ PRECAUCIÓN

Esta es la estructura de 11 nodos que usará **Datatable de n8n** para guardar datos de forma persistente. **NO necesitas base de datos externa**.

---

## 📋 PASO 0: CREAR EL DATATABLE

### En n8n:

1. Click en el **"+"** → **Add node**
2. Busca: **Datatable**
3. Click en el nodo Datatable (sin conectar a nada aún)

### Configuración:

```
Operation: CREATE TABLE
Table Name: licitaciones_vistas
Columns:
├── id          | Type: String   | Primary Key: ✓
├── titulo      | Type: String
├── json_data   | Type: String   | (guardará el JSON completo)
├── fecha_captura | Type: DateTime | Default: NOW()
├── estado      | Type: String   | Default: "enviada"
└── enviado_por | Type: String   | Default: "n8n"
```

4. **Execute node** (ejecutar una sola vez)
5. Verás: `Table created: licitaciones_vistas`

---

## 🎯 ESTRUCTURA DEL WORKFLOW (11 Nodos)

```
┌─────────────────────────────────────────────────────────────┐
│ NODE 1: Schedule Trigger (diario/cada X horas)              │
└─────────────────┬───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│ NODE 2: HTTP GET (obtener cookies)                          │
└─────────────────┬───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│ NODE 3: Code (construir payload)                            │
└─────────────────┬───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│ NODE 4: HTTP POST (enviando búsqueda)                       │
└─────────────────┬───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│ NODE 5: Code (parseador HTML → JSON)                        │
└─────────────────┬───────────────────────────────────────────┘
              ┌───┴────┐
              │         │
      ┌───────▼──┐  ┌───▼────────┐
      │ NODE 6:  │  │ NODE 6b:   │
      │ Datatable│  │ Datatable  │
      │ Query    │  │ Query 2    │
      │(all IDs) │  │(por fecha) │
      └───────┬──┘  └────┬───────┘
              │          │
┌─────────────┴──────────▼───────────────────────────────────┐
│ NODE 7: Code (comparar nuevas vs guardadas)                │
└─────────────┬──────────────────────────────────────────────┘
              │
┌─────────────▼──────────────────────────────────────────────┐
│ NODE 8: Conditional IF (¿hay nuevas?)                      │
└─────────────┬──────────────────────────────────────────────┘
              │
        ┌─────┴─────┐
        │YES        │NO
┌───────▼──────┐    └──────► (END WORKFLOW)
│ NODE 9: Code │
│ Formatear    │
│ Email/Msg    │
└───────┬──────┘
        │
┌───────▼──────────────┐
│ NODE 10: Gmail/      │
│ Email/WhatsApp       │
│ (enviar)             │
└───────┬──────────────┘
        │
┌───────▼──────────────────────────────────────────┐
│ NODE 11: Datatable INSERT                        │
│ (guardar nuevas licitaciones)                    │
└────────────────────────────────────────────────────┘
```

---

## 🔧 CONFIGURACIÓN DETALLADA DE CADA NODO

---

### **NODE 1: SCHEDULE TRIGGER**

```
Type: Schedule

Configuration:
├── Trigger type: Every X [time units]
├── Time interval: 1
├── Time unit: days        (ejecutar cada día)
│   Alternativa: hours (cada hora)
│   Alternativa: minutes (cada 5 minutos para pruebas)
└── At specific time: 08:00  (8 AM)
```

✅ **Resultado**: Se ejecuta automáticamente cada día a las 8 AM.

---

### **NODE 2: HTTP GET (Obtener Cookies)**

```
Method: GET
URL: https://www.mercadopublico.cl/BuscarLicitacion/Home/Buscar

Headers:
├── User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
├── Accept: text/html,application/xhtml+xml
├── Accept-Language: es-ES,es;q=0.9
├── Accept-Encoding: gzip, deflate
├── DNT: 1
├── Cache-Control: no-cache
├── Pragma: no-cache
└── Cookie: [] (vacío, n8n lo llenará)

Options:
✓ Redirect: Follow all redirects
✓ Cookies: Automatically updated
```

💾 **Guarda**: Cookies de sesión automáticamente.

---

### **NODE 3: CODE (Construir Payload)**

**Name**: `Build Payload`

```javascript
const today = new Date();
const sixMonthsAgo = new Date(today.getTime() - 180 * 24 * 60 * 60 * 1000);

const formatDate = (d) => {
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const payload = {
  BuscadorLicitacion: "",
  estadolicitacion: "",
  estadolicitacionTexto: "",
  reparticion: 0,
  palabrasClave: "",
  desde: formatDate(sixMonthsAgo),
  hasta: formatDate(today),
  tipolicitacion: "",
  montoDesde: 0,
  montoHasta: 0,
  regionId: 0,
  provinciaId: 0,
  comunaId: 0,
  actividades: 0,
  modoBusqueda: 0,
  ordenarPor: "FechaCierre",
  tipoOrdenamiento: "Descendente",
  pageNumber: 1,
  pageSize: 50,
};

return [
  {
    json: payload,
  },
];
```

✅ **Resultado**: `{ BuscadorLicitacion: "", estadolicitacion: "", ... }`

---

### **NODE 4: HTTP POST (Enviar Búsqueda)**

**Name**: `Search Licitaciones`

```
Method: POST
URL: https://www.mercadopublico.cl/BuscarLicitacion/Home/Buscar

Headers:
├── Content-Type: application/x-www-form-urlencoded
├── User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
├── Accept: */*
├── X-Requested-With: XMLHttpRequest
└── Referer: https://www.mercadopublico.cl/BuscarLicitacion/Home/Buscar

Body:
└── contentType: form-urlencoded
    └── Copy fields from NODE 3 output

Send Query Params: false
Redirect: Follow
```

⚠️ **IMPORTANTE**: En "Body", hacer click en **✎ Edit** y agregar manualmente:

```
BuscadorLicitacion = {{ $node["Build Payload"].json.BuscadorLicitacion }}
estadolicitacion = {{ $node["Build Payload"].json.estadolicitacion }}
... (todos los campos)
```

✅ **Resultado**: HTML de los 50 resultados.

---

### **NODE 5: CODE (Parseador HTML → JSON)**

**Name**: `Parse HTML`

```javascript
const html = $input.first().json.body;

function decodeHTML(text) {
  if (!text) return "";
  const map = {
    "&#243;": "ó",
    "&#237;": "í",
    "&#225;": "á",
    "&#233;": "é",
    "&#250;": "ú",
    "&#241;": "ñ",
    "&#38;": "&",
    "&#34;": '"',
    "&#39;": "'",
    "&#171;": "«",
    "&#187;": "»",
  };
  return text.replace(/&#\d+;|&\w+;/g, (m) => map[m] || m);
}

// Extraer bloques principales
const bloques =
  html.match(/<div class="lic-bloq-wrap[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g) ||
  [];

const licitaciones = bloques
  .map((bloque) => {
    // ID
    const idMatch = bloque.match(
      /<strong>ID Licita.*?<span class="clearfix">\s*([\w-]+)/,
    );
    const id = idMatch ? idMatch[1].trim() : "";

    // TIPO (LP, LE, LR, CO, etc)
    const tipoMatch = bloque.match(
      /<strong><span>([A-Z]{2,3})<\/span><\/strong>/,
    );
    const tipo = tipoMatch ? tipoMatch[1] : "";

    // ESTADO
    const estadoMatch = bloque.match(
      /<span class="clearfix estado-texto">(.*?)<\/span>/,
    );
    const estado = estadoMatch ? decodeHTML(estadoMatch[1]).trim() : "";

    // TITULO
    const tituloMatch = bloque.match(
      /<h2 class="text-weight-light">(.*?)<\/h2>/,
    );
    const titulo = tituloMatch ? decodeHTML(tituloMatch[1]).trim() : "";

    // DESCRIPCIÓN
    const descMatch = bloque.match(
      /<div class="lic-block-body">[\s\S]*?<p class="text-weight-light">([\s\S]*?)<\/p>/,
    );
    const descripcion = descMatch
      ? decodeHTML(descMatch[1])
          .replace(/<[^>]*>/g, "")
          .trim()
      : "";

    // MONTO
    let monto = "";
    const montoMatch = bloque.match(
      /<strong>Monto[\s\S]{0,50}?<\/strong>([\s\S]{0,300}?)(?=<\/div>|<div class)/,
    );
    if (montoMatch) {
      const montoSpans = montoMatch[1].match(
        /<span[^>]*>"?([^<>]*)"?<\/span>/g,
      );
      if (montoSpans) {
        monto = montoSpans
          .map((s) => s.replace(/<[^>]*>/g, "").trim())
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      }
    }

    // FECHA PUBLICACIÓN
    const fechaPubMatch = bloque.match(
      /<strong>Fecha de publicaci[óo]n<\/strong>[\s\S]{0,50}?<span[^>]*>(\d{2}\/\d{2}\/\d{4})/,
    );
    const fechaPublicacion = fechaPubMatch ? fechaPubMatch[1] : "";

    // FECHA CIERRE
    const fechaCierreMatch = bloque.match(
      /<strong>Fecha de cierre<\/strong>[\s\S]{0,50}?<span[^>]*>(\d{2}\/\d{2}\/\d{4})/,
    );
    const fechaCierre = fechaCierreMatch ? fechaCierreMatch[1] : "";

    // COMPRADOR
    const compradorMatch = bloque.match(
      /<div class="lic-bloq-footer">[\s\S]{0,200}?<strong>(.*?)<\/strong>/,
    );
    const comprador = compradorMatch
      ? decodeHTML(compradorMatch[1]).trim()
      : "";

    return {
      id,
      tipo,
      estado,
      titulo,
      descripcion,
      monto,
      fechaPublicacion,
      fechaCierre,
      comprador,
    };
  })
  .filter((lic) => lic.id);

return [
  {
    json: {
      totalLicitaciones: licitaciones.length,
      licitaciones: licitaciones,
      fechaParseo: new Date().toISOString(),
    },
  },
];
```

✅ **Resultado**:

```json
{
  "totalLicitaciones": 50,
  "licitaciones": [
    {
      "id": "1605-23-LP26",
      "tipo": "LP",
      "titulo": "LP-4609 Servicio de Ciberinteligencia...",
      ...
    }
  ]
}
```

---

### **NODE 6: DATATABLE QUERY (Traer IDs Guardados)**

**Name**: `Get Stored IDs`

```
Operation: Query
Mode: All records
Table: licitaciones_vistas
Limit: 500
```

Output: Array de registros guardados anteriormente.

---

### **NODE 7: CODE (Comparar y Filtrar)**

**Name**: `Compare New vs Stored`

```javascript
const nuevas = $node["Parse HTML"].json.licitaciones;
const guardadas = $node["Get Stored IDs"].json || [];

// Extraer IDs guardados
const idsGuardados = new Set(guardadas.map((r) => r.id));

// Filtrar solo nuevas
const licNuevas = nuevas.filter((lic) => !idsGuardados.has(lic.id));

// Ordenar por fecha de cierre (más próximas primero)
licNuevas.sort((a, b) => {
  const parseDate = (str) => {
    if (!str) return new Date("2099-12-31");
    const [day, month, year] = str.split("/");
    return new Date(`${year}-${month}-${day}`);
  };
  return parseDate(a.fechaCierre) - parseDate(b.fechaCierre);
});

// Preparar respuesta
return [
  {
    json: {
      totalNuevas: licNuevas.length,
      totalAntiguas: guardadas.length,
      licitaciones: licNuevas,
      debeEnviar: licNuevas.length > 0,
      timestamp: new Date().toISOString(),
    },
  },
];
```

✅ **Resultado**:

```json
{
  "totalNuevas": 5,
  "totalAntiguas": 45,
  "licitaciones": [
    /* 5 nuevas */
  ],
  "debeEnviar": true
}
```

---

### **NODE 8: CONDITIONAL (¿Hay nuevas?)**

**Name**: `Should Send?`

```
Condition:
{{ $node["Compare New vs Stored"].json.debeEnviar === true }}

If TRUE: → Continuar a NODE 9
If FALSE: → Detener flujo (o loop)
```

---

### **NODE 9: CODE (Formatear para Email)**

**Name**: `Format Email Body`

```javascript
const lics = $node["Compare New vs Stored"].json.licitaciones;

// Tomar top 5 más urgentes
const top5 = lics.slice(0, 5);

// Construir tabla HTML
let tabla = `
<table style="width:100%; border-collapse: collapse; font-family:Arial">
  <thead>
    <tr style="background:#4CAF50; color:white; padding:10px;">
      <th style="padding:10px; border:1px solid #ddd;">ID</th>
      <th style="padding:10px; border:1px solid #ddd;">Título</th>
      <th style="padding:10px; border:1px solid #ddd;">Monto</th>
      <th style="padding:10px; border:1px solid #ddd;">Cierra</th>
    </tr>
  </thead>
  <tbody>
`;

top5.forEach((lic, idx) => {
  const bgColor = idx % 2 === 0 ? "#f9f9f9" : "#fff";
  tabla += `
    <tr style="background:${bgColor};">
      <td style="padding:10px; border:1px solid #ddd;"><strong>${lic.id}</strong></td>
      <td style="padding:10px; border:1px solid #ddd;">${lic.titulo}</td>
      <td style="padding:10px; border:1px solid #ddd;">${lic.monto || "N/A"}</td>
      <td style="padding:10px; border:1px solid #ddd;"><span style="color:red;"><strong>${lic.fechaCierre}</strong></span></td>
    </tr>
  `;
});

tabla += `</tbody></table>`;

const asunto = `🚨 ${lics.length} Nuevas Licitaciones - Mercado Público Chile`;

const cuerpo = `
<!DOCTYPE html>
<html>
<body style="font-family:Arial; line-height:1.6;">
  <h2 style="color:#333;">📢 Nuevas Licitaciones Detectadas</h2>
  <p>Se encontraron <strong>${lics.length}</strong> nuevas licitaciones en Mercado Público Chile.</p>
  <p><strong>⏰ Top 5 más urgentes (cierran primero):</strong></p>
  
  ${tabla}
  
  <hr>
  <p><small style="color:#999;">
    Generado: ${new Date().toLocaleString("es-CL")} <br>
    Búsqueda: Últimos 180 días
  </small></p>
</body>
</html>
`;

return [
  {
    json: {
      asunto,
      cuerpo,
      destinatarios: "tu-email@example.com",
      licitaciones: lics,
      totalNuevas: lics.length,
    },
  },
];
```

---

### **NODE 10: SEND EMAIL**

**Name**: `Send Email`

```
Type: Gmail / Email Connector

Configuration:
├── From: your-email@gmail.com
├── To: {{ $node["Format Email Body"].json.destinatarios }}
├── Subject: {{ $node["Format Email Body"].json.asunto }}
├── Body (HTML): {{ $node["Format Email Body"].json.cuerpo }}
└── Attachments: [] (vacío)
```

⚠️ **IMPORTANTE**:

- Si **Gmail**: Usar contraseña de aplicación (no la normal)
- Si **Outlook/otro**: Usar App Password

---

### **NODE 11: DATATABLE INSERT (Guardar Nuevas)**

**Name**: `Save to Datatable`

```
Operation: INSERT / UPSERT
Table: licitaciones_vistas
Columns:
├── id: {{ $item(0).id }}
├── titulo: {{ $item(0).titulo }}
├── json_data: {{ JSON.stringify($item(0)) }}
├── fecha_captura: {{ new Date().toISOString() }}
├── estado: "enviada"
└── enviado_por: "n8n"

For Each: ✓ YES
```

💾 **Resultado**: Guarda los 5 en el Datatable.

---

## 🧪 PRUEBAS PASO A PASO

### **Test 1: Ejecutar manualmente (sin schedule)**

```
1. Click "Execute workflow"
2. Verificar que NODE 1 dispara
3. Verificar que NODE 2 obtiene cookies
4. Verificar que NODE 4 trae HTML
5. Verificar que NODE 5 parsea correctamente (>0 licitaciones)
```

### **Test 2: Verificar Datatable después de envío**

```
1. En n8n, agregar nodo Datatable → QUERY
2. Ver si los registros están en la tabla
3. Contar total de registros
```

### **Test 3: Segunda ejecución**

```
1. Ejecutar workflow nuevamente
2. Verificar que compareación funciona
3. Si no hay nuevas → debeEnviar = false
4. Email NO se envía
5. Verificar log en NODE 8
```

---

## 🔍 DEBUGGING COMÚN

| Problema                   | Solución                                                  |
| -------------------------- | --------------------------------------------------------- |
| **NODE 2 sin cookies**     | Verificar URL correcta, agregar headers                   |
| **NODE 4 retorna 403/401** | Cookies expiradas, re-intentar NODE 2 primero             |
| **NODE 5 no parsea nada**  | Revisar estructura HTML (puede cambiar en mercadopublico) |
| **Datatable vacío**        | Ejecutar primero NODE que crea tabla (PASO 0)             |
| **Duplicados en email**    | NODE 7 comparación no funcionando, revisar IDs            |
| **Email no llega**         | Verificar credenciales, app password en Gmail             |

---

## 📊 MONITOREO

### Ver datos guardados:

```
1. Agregar nodo Datatable → QUERY
2. Ejecutar y visualizar todos los registros
3. Filtrar por fecha:
   WHERE fecha_captura > '2026-04-14'
```

### Estadísticas:

```sql
SELECT COUNT(*) FROM licitaciones_vistas        -- Total guardadas
SELECT COUNT(DISTINCT comprador) FROM ...       -- Compradores únicos
SELECT * FROM ... ORDER BY fecha_cierre ASC     -- Próximas a cerrar
```

---

## 🚀 MEJORAS FUTURAS

- [ ] Filtrar por región/comprador específico
- [ ] Agregar campo `palabras_clave` para búsquedas personalizadas
- [ ] Notificación en WhatsApp + Email
- [ ] Integración con Slack
- [ ] Análisis con Claude/OpenAI
- [ ] Sistema de favoritos/watchlist
- [ ] Exportar a CSV

---

**¿Necesitas ayuda en algún nodo específico?** 📞
