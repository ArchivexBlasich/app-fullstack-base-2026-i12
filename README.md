<a href="https://www.gotoiot.com/">
    <img src="doc/gotoiot-logo.png" alt="logo" title="Goto IoT" align="right" width="60" height="60" />
</a>

Web App Full Stack Base
=======================

Trabajo final de la materia **Desarrollo de Aplicaciones Web** (CEIoT - FIUBA, 12va cohorte 2026),
hecho sobre la maqueta [app-fullstack-base](https://github.com/gotoiot/app-fullstack-base) de Goto IoT.

La aplicación es un panel de domótica que corre sobre Docker: un cliente web hecho en **TypeScript**
con **Materialize**, un servicio en **NodeJS** con **Express**, y una base de datos **MySQL**. Desde el
navegador se pueden ver los dispositivos de la casa y prenderlos o apagarlos, y además darlos de alta,
editarlos y borrarlos.

## Funcionalidades

Sobre las propuestas del enunciado:

**Frontend**

* Edición de dispositivos existentes: nombre, descripción y tipo. Se abre en un modal con los datos ya cargados.
* Alta de dispositivos nuevos desde el mismo modal, y baja con confirmación previa.
* Filtro de la lista por tipo de dispositivo: un botón abre un modal, se elige el tipo y la lista queda
mostrando solo esos dispositivos. El botón pasa a decir qué filtro está puesto, para que no parezca que
faltan dispositivos.
* Estado con valores reales para los dispositivos que no son de prendido/apagado: la lámpara regulable va de
0 a 1 y el termostato de 15 a 30 °C. Los dos se controlan con un deslizante de Materialize, mientras que las
lámparas y las persianas siguen con el switch.

**Backend**

* Actualización de cualquier campo del dispositivo, no solo del estado (`name`, `description`, `type`, `state`).
* Alta de un dispositivo nuevo.
* Baja de un dispositivo.

**Además**

* El switch de la lista sigue funcionando para prender y apagar, y los deslizantes regulan la intensidad de la
luz regulable y la temperatura del termostato (ahora sí guardan en la base).
* La lista se carga sola al abrir la página y se refresca después de cada cambio.
* Los mensajes de éxito y de error se muestran con los *toast* de Materialize.

## Comenzando 🚀

### Requisitos

Solo hace falta tener instalado **Docker** y **Docker Compose**. Las dependencias de Node, el compilador
de TypeScript, MySQL y PHPMyAdmin ya vienen resueltos por las imágenes de Docker, así que **no hay que
instalar nada con `npm`**.

* [Docker](https://docs.docker.com/get-docker/)
* [Docker Compose](https://docs.docker.com/compose/install/)

### Ejecutar la aplicación

Desde la raíz del proyecto:

```sh
docker-compose up
```

> En las instalaciones nuevas Docker Compose viene como plugin de Docker, y el comando es
> `docker compose up` (con espacio en vez de guion). Los dos hacen lo mismo.

Ese es el **único comando necesario**. Al ejecutarlo se levantan los cuatro servicios:

1. `mysql-server` crea la base `smart_home` a partir de `db/dumps/smart_home.sql`.
2. `ts-compiler` compila el TypeScript de `src/frontend/ts` a JavaScript en `src/frontend/js`.
3. `node-backend` arranca la API y sirve el cliente web.
4. `mysql-admin` levanta PHPMyAdmin.

Cuando la consola muestra `NodeJS API running correctly` y `Connected to DB under thread ID`, ya se puede usar:

* Cliente web: [http://localhost:8000/](http://localhost:8000/)
* Administrador de la base: [http://localhost:8001/](http://localhost:8001/) (usuario `root`, contraseña `userpass`)

Para bajarlo:

```sh
docker-compose down
```

### Volver a empezar de cero

La base se crea sola **solamente si el directorio `db/data` está vacío**. Si se quiere recrear con los datos
originales del dump hay que borrar ese directorio (lo crea MySQL, así que pide permisos de administrador):

```sh
docker-compose down
sudo rm -rf db/data
docker-compose up
```

## Cómo funciona 🔧

![architecture](doc/architecture.png)

### El cliente web

Es una Single Page Application: el usuario nunca cambia de página, todo pasa en `src/frontend/index.html` y
el contenido se arma y se modifica desde TypeScript con `XMLHttpRequest`.

El código está organizado en clases, siguiendo lo que se vio en la materia:

| Archivo | Qué hace |
| --- | --- |
| `main.ts` | La clase `Main`. Escucha los eventos del DOM, pide los datos y dibuja la lista. |
| `frameWork.ts` | La clase `FrameWork`. Tiene un solo método `ejecutarRequest` que hace todas las peticiones HTTP y conserva la acción asociada a cada una. |
| `ResponseListener.ts` | La interfaz que obliga a tener un método `handlerResponse` para procesar la respuesta. |
| `device.ts` | La clase `Device`, con los mismos campos que la tabla de la base. |
| `persona.ts`, `usuario.ts` | Las clases de los primeros ejercicios de la cursada. |

`Main` implementa `EventListenerObject` y `ResponseListener`, así que se puede pasar a sí misma como oyente
de los eventos del DOM y como oyente de las respuestas del servidor. Cada petición recibe su acción (`listar`,
`guardar`, `borrar` o `estado`) al responder, para que dos operaciones solapadas no se interpreten cruzadas.
Mientras un alta o una edición está esperando respuesta, otro clic en Guardar no inicia una petición duplicada.

Los formularios de alta y edición son **un solo modal** de Materialize (`#modalDispositivo`). Si el campo
oculto `iId` está vacío el modal está en modo alta y guarda con `POST`; si tiene un id, está en modo edición
y guarda con `PUT`. El borrado usa un segundo modal (`#modalBorrar`) para pedir confirmación antes de mandar
el `DELETE`.

El filtro por tipo es un tercer modal (`#modalFiltro`) con radio buttons: al aplicar, se guarda el tipo elegido
en el atributo `filtro` de `Main` y la lista se vuelve a dibujar salteando los que no coinciden. Como ya tenemos
todos los dispositivos cargados en memoria, filtrar **no hace ninguna petición nueva** al servidor.

El tipo de dispositivo se elige con radio buttons de Materialize. Los dispositivos se muestran en una **grilla**
usando el sistema de 12 columnas de Materialize: un `div class="row"` que contiene un `div class="col s12 m6 l4"`
por dispositivo, así se ven 1 por fila en celular, 2 en tablet y 3 en pantalla grande. Adentro de cada columna va
una `card` con el nombre, la descripción y los controles. Cada tarjeta muestra el ícono de Material Icons que
corresponde al tipo (`lightbulb_outline`, `window`, `thermostat`, `wb_incandescent`) y los botones de editar y
borrar, todos con la clase `small` (32px). Sin esa clase los íconos heredan los 14px del texto, porque
`.material-icons` no trae tamaño propio.

El tipo decide cómo se controla el estado desde la lista y el ícono que se muestra en el encabezado de la tarjeta:

| Tipo | Control | Rango |
| --- | --- | --- |
| `0` lámpara | switch | 0 apagada / 1 prendida |
| `1` persiana | switch | 0 cerrada / 1 abierta |
| `2` termostato | deslizante | 15 a 30 °C, paso 0.5 |
| `3` lámpara regulable | deslizante | 0 a 1, paso 0.1 |

El rango de cada tipo está en `rangoDelTipo()` dentro de `main.ts`: la app lo usa para armar el
`input type="range"` y para mostrar la unidad al lado del número. Si se edita un dispositivo y se cambia su
tipo, el estado se reinicia a un valor válido: `0` para los tipos binarios y la lámpara regulable, o `15 °C`
para el termostato. Si el tipo no cambia, la edición conserva el estado actual.

El deslizante manda el valor a la base recién cuando se suelta, no mientras se arrastra, para no llenar el
servidor de peticiones. Mientras se mueve, el número que está al lado se va actualizando.

### El servicio web

Está en `src/backend/index.js`. Es un servidor Express que:

* sirve los archivos estáticos del cliente web desde `/home/node/app/static/`,
* expone los endpoints `/devices` y `/cambiarEstado` que hablan JSON,
* y se conecta a MySQL con el driver `mysql` (`src/backend/mysql-connector.js`).

Las consultas usan `?` como marcador de posición y le pasan los valores al driver en un arreglo aparte, así
no hay que armar el SQL concatenando strings y un nombre con apóstrofo no rompe la consulta.

### La base de datos

Una sola tabla, `Devices`, definida en `db/dumps/smart_home.sql`:

| Campo | Tipo | Para qué |
| --- | --- | --- |
| `id` | `int` autoincremental | Identificador del dispositivo. |
| `name` | `varchar(64)` | Nombre, por ejemplo "Lámpara 1". |
| `description` | `varchar(128)` | Dónde está, por ejemplo "Luz living". |
| `state` | `float` | 1 prendido y 0 apagado en lámparas y persianas, la temperatura en el termostato y la intensidad en la lámpara regulable. |
| `type` | `int` | 0 lámpara, 1 persiana, 2 termostato, 3 lámpara regulable. |

## API del backend 📡

Todo se manda y se recibe como JSON (`Content-Type: application/json`). El backend escucha en el puerto
**3000**, que Docker publica en el **8000** del host.

El campo `state` acepta las dos formas, así el switch y los deslizantes usan el mismo endpoint:

* `true` o `false` para los dispositivos de prendido/apagado, que se guardan como 1 y 0.
* Un número para el termostato y para la lámpara regulable.

El backend valida que sea un booleano o un número y devuelve `400` con cualquier otra cosa. El rango concreto de
cada tipo (mínimo, máximo y paso) lo aplica la app en el deslizante; para validarlo también del lado del servidor
habría que consultar el tipo del dispositivo en cada actualización.

| Método | Ruta | Para qué | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/devices/` | Devuelve todos los dispositivos. | `200` con un arreglo de dispositivos |
| `GET` | `/devices/:id` | Devuelve un dispositivo. | `200` con un arreglo de un dispositivo |
| `POST` | `/devices` | Agrega un dispositivo. | `200` con `{ mensaje, id }` |
| `PUT` | `/devices/:id` | Actualiza los campos que se manden. | `200` con `{ mensaje }` |
| `DELETE` | `/devices/:id` | Borra un dispositivo. | `200` con `{ mensaje }` |
| `POST` | `/cambiarEstado` | Prende o apaga un dispositivo. | `200` con `{ mensaje }` |

Los errores devuelven siempre un JSON con la forma `{ "mensaje": "..." }`:

* `400` si falta un dato o no es válido (por ejemplo un tipo que no es número).
* `404` si el `id` no existe.
* `500` si falla la consulta a la base.

### Ejemplos

Traer todos los dispositivos:

```sh
curl http://localhost:8000/devices/
```

```json
[
  { "id": 1, "name": "Lampara 1", "description": "Luz living", "state": 1, "type": 0 }
]
```

Agregar un dispositivo. `state` es opcional: los tipos binarios y la lámpara regulable arrancan en `0`,
y el termostato en `15 °C`:

```sh
curl -X POST http://localhost:8000/devices \
  -H "Content-Type: application/json" \
  -d '{"name":"Luz Patio","description":"Luz del fondo","type":0}'
```

```json
{ "mensaje": "Dispositivo agregado", "id": 7 }
```

Actualizar cualquier campo. Se puede mandar uno solo o todos:

```sh
curl -X PUT http://localhost:8000/devices/7 \
  -H "Content-Type: application/json" \
  -d '{"name":"Luz Patio Editada","type":1}'
```

```json
{ "mensaje": "Dispositivo actualizado" }
```

Borrar un dispositivo:

```sh
curl -X DELETE http://localhost:8000/devices/7
```

```json
{ "mensaje": "Dispositivo borrado" }
```

Prender un dispositivo:

```sh
curl -X POST http://localhost:8000/cambiarEstado \
  -H "Content-Type: application/json" \
  -d '{"id":1,"state":true}'
```

```json
{ "mensaje": "Estado actualizado" }
```

Regular un termostato a 22.5 °C:

```sh
curl -X POST http://localhost:8000/cambiarEstado \
  -H "Content-Type: application/json" \
  -d '{"id":7,"state":22.5}'
```

```json
{ "mensaje": "Estado actualizado" }
```

Regular una lámpara al 50%:

```sh
curl -X POST http://localhost:8000/cambiarEstado \
  -H "Content-Type: application/json" \
  -d '{"id":9,"state":0.5}'
```

```json
{ "mensaje": "Estado actualizado" }
```

## Estructura del proyecto

```sh
├── db                          # directorio de la DB
│   ├── data                    # datos de MySQL (se crea solo, no se versiona)
│   └── dumps
│       └── smart_home.sql      # estructura y datos iniciales de "smart_home"
├── doc                         # documentacion y teoria de las clases
└── src
│   ├── backend                 # backend de la aplicacion
│   │   ├── index.js            # endpoints de la API
│   │   ├── mysql-connector.js  # conexion a la base de datos
│   │   └── package.json        # configuracion del proyecto NodeJS
│   └── frontend
│       ├── js                  # JavaScript compilado (se genera solo, no se versiona)
│       ├── static              # css, imagenes y la libreria de Materialize
│       ├── ts                  # codigo TypeScript
│       └── index.html          # pagina principal del cliente
├── docker-compose.yml          # los cuatro servicios de la aplicacion
├── CHANGELOG.md                # cambios del proyecto
└── README.md                   # este archivo
```

## Detalles de la ejecución 🐳

Los servicios de `docker-compose.yml` no arrancan todos a la vez, porque el backend necesita que la base ya
esté escuchando y que el JavaScript esté compilado:

* `mysql-server` tiene un `healthcheck` con `mysqladmin ping`, y `node-backend` espera a que esté `healthy`.
  Sin eso el backend se conectaba antes que MySQL y la primera consulta devolvía error.
* `ts-compiler` compila una sola vez y termina, y `node-backend` espera a que termine bien. Si el TypeScript
  tiene errores de compilación el stack no arranca, así no se sirve una página sin su JavaScript.
* El directorio `src/frontend/js` está en `.gitignore` porque es código generado.

## Verificaciones ✅

Las pruebas usan `node:test` y requieren **Node 18 o superior solamente para ejecutarlas**; la aplicación sigue
necesitando únicamente Docker. Las pruebas de frontend corren sobre el JavaScript generado, así que primero hay
que compilar. Las pruebas HTTP crean y borran dispositivos: hay que ejecutarlas contra una copia descartable del
stack, no contra una base con datos que se quieran conservar.

```sh
docker-compose run --rm ts-compiler
node --test src/frontend/test/main.dom.test.js
BASE_URL=http://localhost:8000 node --test src/backend/test/devices.test.js
```

`BASE_URL` es obligatorio en las pruebas HTTP para evitar que apunten accidentalmente a otro entorno.

## Tecnologías utilizadas 🛠️

* [Docker](https://www.docker.com/) - Ejecución de contenedores.
* [Docker Compose](https://docs.docker.com/compose/) - Administración de los servicios.
* [Node JS](https://nodejs.org/es/) - Ejecución de JavaScript en el backend.
* [Express](https://expressjs.com/) - Rutas y endpoints del backend.
* [MySQL](https://www.mysql.com/) - Base de datos.
* [PHPMyAdmin](https://www.phpmyadmin.net/) - Administrador web de la base.
* [TypeScript](https://www.typescriptlang.org/) - Superset de JavaScript con tipos y clases.
* [Materialize](https://materializecss.com/) - Componentes y estilos de Material Design.

## Autores 👥

* **[Agustin Bassi](https://github.com/agustinBassi)**: Ideación, puesta en marcha y mantenimiento del proyecto base.
* **[Ernesto Giggliotti](https://github.com/ernesto-g)**: Creación inicial del frontend, elección de Material Design.
* **[Brian Ducca](https://github.com/brianducca)**: Conexión del backend a la base de datos, imagen de Docker.

El código de la aplicación y este README son parte del trabajo final de la materia.

## Licencia 📄

Este proyecto está bajo Licencia ([MIT](https://choosealicense.com/licenses/mit/)). Podés ver el archivo
[LICENSE](LICENSE) para más detalles.

---

**Copyright © Goto IoT 2021** ⌨️ [**Website**](https://www.gotoiot.com) ⌨️ [**Group**](https://groups.google.com/g/gotoiot) ⌨️ [**Github**](https://www.github.com/gotoiot) ⌨️ [**Twitter**](https://www.twitter.com/gotoiot) ⌨️ [**Wiki**](https://github.com/gotoiot/doc/wiki)
