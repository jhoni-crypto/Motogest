# MotoGest

Aplicación para pequeños talleres de motocicletas. Registra clientes, motocicletas y servicios, permite consultar el historial por motocicleta y da seguimiento a cada trabajo desde pendiente hasta entregado.

## Integrantes

Agrega los nombres y números de control del equipo antes de entregar.

## Requisitos

- Node.js 22 y npm.
- MongoDB accesible desde el backend. Los comandos siguientes usan Docker para ejecutarlo localmente.

## Instalación y ejecución

Desde la raíz, inicia la base de datos una sola vez.

```bash
docker run -d --name motogest-mongo -p 127.0.0.1:27017:27017 -v motogest-mongo:/data/db mongo:8
```

Si ya existe el contenedor, usa `docker start motogest-mongo`. Si tienes Docker Compose, puedes usar `docker compose up -d mongo` en lugar de crear el contenedor con `docker run`. También puedes usar una instancia de MongoDB existente ajustando la URI.

En una terminal, prepara el backend.

```bash
cd backend
npm ci
cp .env.example .env
```

Edita `.env` y configura `JWT_SECRET` con el valor que te dé `openssl rand -hex 32`. Después ejecuta lo siguiente.

```bash
npm run seed
npm start
```

En otra terminal, desde la raíz del repositorio.

```bash
cd frontend
npm ci
npm run dev
```

Abre `http://localhost:5173`, crea tu cuenta e inicia sesión. La API queda en `http://localhost:3000/api/v1`.

| Variable | Propósito |
| --- | --- |
| `MONGO_URI` | Conexión a la base de datos de MotoGest |
| `JWT_SECRET` | Clave privada para firmar y verificar sesiones |
| `FRONTEND_ORIGIN` | Origen autorizado por CORS |
| `PORT` | Puerto de Express |
| `VITE_API_URL` | URL de la API si difiere de la predeterminada |

`npm run seed` agrega tres clientes, tres motocicletas y 15 servicios de ejemplo. Puedes ejecutarlo de nuevo sin duplicar los registros de muestra existentes.

## Usar MongoDB Atlas

Si ya tienes un clúster, en Atlas abre **Connect → Drivers** y selecciona **Node.js**. Crea un usuario de base de datos con permiso de lectura y escritura sobre `motogest` y autoriza la IP pública desde la que se ejecutará el backend.

Copia la cadena en `backend/.env`. Agrega `/motogest` después del host y antes de los parámetros. Ejemplo con valores ficticios:

```dotenv
MONGO_URI=mongodb+srv://USUARIO:CONTRASEÑA@CLUSTER.mongodb.net/motogest
```

Sustituye los valores por los de Atlas y codifica los caracteres especiales de la contraseña para la URL. Trata la cadena completa como una credencial. Después ejecuta `npm run seed` y `npm start` desde `backend/`. Los datos de ejemplo se cargan en Atlas. Para inspeccionarlos con el shell de la práctica de clase, abre **Connect → Shell** y sigue el comando que proporciona Atlas.

## Recorrido para la revisión

1. Registra un usuario, vuelve a usar el mismo correo e inicia sesión.
2. Crea un cliente, elige ese cliente al registrar una motocicleta y elige la motocicleta al crear un servicio.
3. Abre el detalle del servicio y avanza su estado. Al abrir la moto, usa **Historial de servicios**.
4. Busca servicios y combina los filtros por estado y tipo. Usa los datos semilla para verificar la paginación.
5. Intenta eliminar un cliente con motos o una moto con servicios. La API responde con 409.
6. Recarga para verificar la sesión y ciérrala para comprobar que se protegen las vistas.

Con la API local encendida, ejecuta `npm --prefix backend run verify:api`

La verificación también comprueba que un costo negativo se rechace con HTTP 400 y no modifique el servicio.

 desde la raíz para repetir una prueba del recorrido. La prueba usa registros temporales y los elimina al terminar. Puedes definir `API_URL` para indicar otra URL de una instancia de desarrollo.

## Arquitectura

React consume Express por HTTP. La API usa rutas, controladores, servicios, modelos de Mongoose, esquemas de Joi y middleware. MongoDB conserva los documentos. Una motocicleta referencia a su cliente y un servicio referencia a su motocicleta.

La sección **Mi cuenta** permite consultar, editar y eliminar la cuenta activa. El servidor guarda la contraseña con bcrypt. Para registrarse o cambiarla se requieren al menos ocho caracteres, una mayúscula, una minúscula y un número. La interfaz usa un JWT con caducidad y lo retira del navegador al cerrar sesión.

Para guardar cambios de Git, revisa primero `git status` y `git diff`. Añade los archivos de un cambio concreto con `git add <archivo>` y guarda un mensaje descriptivo con `git commit -m "feat: describe el cambio"`. Usa `git push` una vez configurado el repositorio remoto del equipo.
