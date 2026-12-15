# DAW Base App - Changes Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).


## 3.4.1

* Arreglos de consistencia y robustez
    * `GET /devices/:id` usa parametros y devuelve 404 si el dispositivo no existe
    * Cada peticion conserva su accion al responder, aunque haya operaciones solapadas
    * Un doble clic en Guardar no repite el alta o la edicion, y se puede reintentar despues de un error
    * Un termostato nuevo sin estado arranca en 15 °C; al cambiar el tipo se guarda un estado valido
    * Editar sin cambiar el tipo conserva el estado actual
    * Pruebas HTTP del backend y pruebas de eventos DOM del frontend

## 3.4.0

* Los dispositivos se muestran en una grilla
    * Se cambia la lista vertical por columnas de Materialize (`row` + `col s12 m6 l4`)
    * Cada dispositivo va en una `card` con el nombre, la descripcion y los controles
    * Los 4 tipos usan iconos de Material Icons a 32px (`small`) en vez de los PNG
    * Los iconos de editar y borrar pasan a 32px (`small`), antes heredaban los 14px del texto
    * 1 dispositivo por fila en celular, 2 en tablet y 3 en pantalla grande
    * No se agrega CSS propio: todo con clases de Materialize

## 3.3.0

* Filtro por tipo de dispositivo
    * Boton nuevo que abre un modal para elegir que tipo de dispositivo ver
    * El filtro se aplica sobre la lista ya cargada, sin pedir nada al servidor
    * El boton muestra que filtro esta puesto, para que no parezca que faltan dispositivos
    * Si se da de alta un dispositivo de otro tipo, el filtro vuelve a "Todos"
    * Si el filtro no encuentra nada, la lista avisa en vez de quedar vacia
    * Se saca el boton "Consultar", que solo recargaba la lista y ya no hacia falta porque se recarga sola

## 3.2.0

* Rangos realistas en los deslizantes
    * El termostato pasa a manejarse en grados: de 15 a 30 °C con paso de 0.5
    * Nuevo tipo `3` (lampara regulable), que va de 0 a 1 con paso de 0.1
    * El rango de cada tipo esta en `rangoDelTipo()` y lo aplica la app en el deslizante
    * El backend valida que el estado sea un numero o un booleano (antes exigia entre 0 y 1)
    * Dos lamparas regulables de ejemplo en el dump, y los termostatos con 21.5 y 19 grados

## 3.1.0

* Tercer tipo de dispositivo
    * Nuevo tipo `2` (termostato), que se controla con un deslizante en lugar del switch
    * La columna `state` pasa de `int` a `float` para guardar valores reales entre 0 y 1
    * El backend acepta `true`/`false` o un numero entre 0 y 1, y rechaza el resto con 400
    * Dos termostatos de ejemplo en el dump de la base
    * El deslizante manda el valor al soltar y muestra el numero al lado

## 3.0.0

* Trabajo final
    * Backend: endpoints para agregar, actualizar cualquier campo y borrar dispositivos
    * Backend: `/cambiarEstado` ahora actualiza la base (antes solo hacia un log)
    * Frontend: modal de alta y edición de dispositivos
    * Frontend: borrado con confirmación y botones de editar y borrar en cada fila
    * Frontend: la lista se carga sola al abrir la pagina y ya no se duplican las filas
    * Frontend: se agregan `PUT` y `DELETE` a la clase `FrameWork`
    * Docker: MySQL tiene healthcheck y el backend espera a que este listo, asi `docker-compose up`
      levanta todo en un solo intento
    * Docker: el compilador de TypeScript compila antes de que arranque el backend
    * README completo con las funcionalidades, los endpoints y ejemplos

## 2.2.0

* Project modification
    * Adds TypeScript compiler service to Docker Compose
    * Reestructures frontend folder for TypeScript
    * Adds new info to README accordingly
    * Changes project architecture image

## 2.1.0

* Project modification
    * Enhaces README accordingly to Goto IoT
    * Adds example of finished application
    * Removes unnecessary frontend images
    * Changes src code folders names

## 2.0.0

* Project modification
    * Changes project and organization names
    * Removes Typescript container
    * Removes Typescript Code
    * Executes Javascript code directly
    * Changes licence to MIT
    * Modifies README accordingly

## 1.0.0

* Project creation
    * Docker Compose implementation for whole project.
    * Typescript compilation into docker-compose.
    * MySQL 5.7 DB Server.
    * PHPMyAdmin.
    * NodeJS backend application.
    * Materialize CSS framework.
