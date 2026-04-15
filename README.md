# n8n con Python integrado

Configuración de n8n con Python 3 y librerías integradas en el contenedor.

## Requisitos

- Docker
- Docker Compose

## Uso

### 1. Construir y ejecutar

```bash
cd /home/ando-desktop/Escritorio/testing_scrap_chilecompra
docker-compose up -d --build
```

Esto:

- ✅ Construye la imagen de n8n con Python 3 integrado
- ✅ Instala `requests` y `beautifulsoup4`
- ✅ Inicia n8n en `http://localhost:5678`

### 2. Acceder a n8n

Abre `http://localhost:5678` en tu navegador.

### 3. Usar Python en n8n

Ahora puedes usar el nodo **"Code"** con lenguaje Python directamente:

- Nodo → **Code**
- Lenguaje: **Python**
- Código: puedes importar `requests`, `beautifulsoup4`, etc.

O usa **"Execute Command"**:

```bash
python3 /home/node/scrapper.py
```

### 4. Detener

```bash
docker-compose down
```

## Paquetes instalados

- `requests` - para fazer requisições HTTP
- `beautifulsoup4` - para parsear HTML
