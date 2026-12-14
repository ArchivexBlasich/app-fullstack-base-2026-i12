# DAW Base App - Changes Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).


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
