# Configuración de Supabase para Pakova

## Crear y preparar el proyecto

1. Creá un proyecto en Supabase y guardá la contraseña de la base de datos en un gestor de contraseñas.
2. En **SQL Editor**, ejecutá `supabase/schema.sql` una sola vez para crear las tablas y datos iniciales.
3. Ejecutá, en orden por nombre, todos los archivos de `supabase/migrations/`. `20261209003000_restrict_customer_data_access.sql` limita el acceso a reservas y pedidos a administradores autenticados; `20261209004000_align_catalog_ids.sql` alinea los IDs de servicios/productos con los que usa la web; `20261209144500_persist_service_catalog.sql` sincroniza los catálogos de servicios con Supabase y desactiva los servicios actuales para dejarlos vacíos; `20261209170500_require_turnstile_for_public_submissions.sql` cierra las inserciones anónimas directas.
   Si solo necesitás desactivar los servicios activos manualmente, podés usar `supabase/empty_service_catalog.sql`. Ejecutalo una sola vez; si volvés a ejecutarlo, también desactivará cualquier servicio que hayas agregado después.
4. En **Authentication → Users**, creá manualmente el usuario administrador. Desactivá el registro público de usuarios.
5. En **SQL Editor**, asigná el rol de administrador al correo creado:

   ```sql
   UPDATE auth.users
   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb)
     || '{"role":"admin"}'::jsonb
   WHERE email = 'admin@tu-dominio.com';
   ```

   Cerrá y volvé a iniciar sesión después de asignar el rol para renovar el token.
6. En Cloudflare, creá un widget Turnstile para el dominio público y copiá la site key y la secret key. En **Project Settings → API** de Supabase, copiá la URL, la clave pública `anon`/`publishable` y la clave `service_role`. No uses nunca `service_role` en el navegador ni en variables `NEXT_PUBLIC_*`.
7. Configurá estas variables en el proveedor de despliegue (y localmente en `.env.local`):

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica
   SUPABASE_SERVICE_ROLE_KEY=tu-clave-service-role
   NEXT_PUBLIC_TURNSTILE_SITE_KEY=tu-site-key-de-turnstile
   TURNSTILE_SECRET_KEY=tu-secret-key-de-turnstile
   TURNSTILE_ALLOWED_HOSTNAMES=pakova.vercel.app
   NEXT_PUBLIC_WHATSAPP_NUMBER=595972995266
   NEXT_PUBLIC_SITE_URL=https://pakova.vercel.app
   ```

   `SUPABASE_SERVICE_ROLE_KEY` y `TURNSTILE_SECRET_KEY` son secretos de servidor: guardalos solo en variables de entorno de Vercel/locales sin prefijo `NEXT_PUBLIC_` y nunca los compartas en el chat ni los agregues al repositorio. `TURNSTILE_ALLOWED_HOSTNAMES` acepta los hostnames separados por coma; incluye el dominio de producción y cualquier dominio de vista previa que quieras permitir.

   En Vercel, configurá `NEXT_PUBLIC_SITE_URL` con el dominio público de producción (incluyendo `https://`). Se usa para los canonical URLs, sitemap y metadatos de redes sociales. Si conectás un dominio propio, actualizá también esta variable y los hostnames permitidos de Turnstile.

   Las reservas y pedidos públicos ahora se envían a `/api/public-submissions`: el servidor valida Turnstile y solo entonces escribe en Supabase. La migración revoca las inserciones directas de `anon`; aplicala junto con el despliegue y no publiques sin configurar las tres claves requeridas.

## Verificación antes del lanzamiento

- Confirmá que los formularios públicos funcionan con una verificación Turnstile válida, y que un visitante anónimo no puede insertar directamente en las tablas ni leer/modificar registros existentes.
- Confirmá que el usuario con `app_metadata.role = admin` puede acceder a `/admin` y gestionar reservas.
- Verificá en **Database → Policies** que las políticas de las tablas coincidan con el esquema y las migraciones.
- Desplegá bajo HTTPS para que el service worker y la instalación de la PWA funcionen.
- No habilites el lanzamiento con valores de ejemplo ni sin validar las operaciones desde el proyecto real.

## Riesgo pendiente

La creación pública de reservas y pedidos todavía acepta importes enviados por el navegador. No publiques compras con cobro automático hasta añadir cálculo y validación de precios del lado del servidor o de la base de datos. Los productos de la tienda y algunos ajustes del panel todavía mantienen almacenamiento local; los catálogos de Car Wash y Barbería, la administración de barberos y las reservas/pedidos usan Supabase.
