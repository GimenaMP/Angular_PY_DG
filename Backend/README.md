# Backend Django para Frontend Angular

Proyecto Django 5 + Django REST Framework que expone endpoints REST para clientes, productos, vendedores, rutas, evidencias fotográficas, reportes y autenticación JWT.

## Configuración rápida

1. Crear entorno virtual e instalar dependencias
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
2. Duplicar `.env.example` como `.env` y ajustar credenciales.
3. Aplicar migraciones y cargar datos demo
   ```powershell
   python manage.py migrate
   python manage.py createdemo
   ```
4. Levantar servidor
   ```powershell
   python manage.py runserver
   ```

## Endpoints principales (`/api/`)

- `POST /auth/login/` → obtiene JWT
- CRUD clientes: `/clientes/`
- CRUD productos: `/productos/`
- CRUD vendedores: `/vendedores/` y `/vendedores/{dpi}/visitas/`
- CRUD rutas: `/rutas/`, `/rutas/{id}/recorridos/`, `/rutas/{id}/comparacion-tiempos/`
- Importación clientes CSV: `POST /importaciones/clientes/csv/`
- CRUD evidencias fotográficas: `/evidencias/` (filtra por `nit_cliente`, `id_ruta`, `id_venta`)
- Subida rápida de evidencias: `POST /evidencias/subir/` con `multipart/form-data` (`archivo` o `imagen`)
- Reportes PDF: `POST /reportes/` y descarga con `GET /reportes/descargar/{uuid}/`

Usa `samples/clientes_ejemplo.csv` como plantilla para cargas masivas. Las evidencias guardan la imagen en `MEDIA_ROOT` y devuelven `imagen_url` lista para mostrar en frontend.
