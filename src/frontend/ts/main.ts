
class Main implements EventListenerObject,ResponseListener{
    public persona: Persona;
    public fw: FrameWork;

    private dispositivos: Array<Device> = [];
    private idParaBorrar: number = 0;
    private filtro: number = -1;
    private tipoGuardado: number = -1;
    private guardando: boolean = false;
    private modalDispositivo: any = null;
    private modalBorrar: any = null;
    private modalFiltro: any = null;

    constructor() {

        this.persona = new Persona("Matias", "Ramos", 321321);
        this.fw = new FrameWork();

        this.modalDispositivo = M.Modal.init(document.getElementById("modalDispositivo"), null);
        this.modalBorrar = M.Modal.init(document.getElementById("modalBorrar"), null);
        this.modalFiltro = M.Modal.init(document.getElementById("modalFiltro"), null);

        this.buscarDevices();
    }

    handleEvent(object: Event): void {

        let elemento: HTMLElement = <HTMLElement>object.target;

        if (elemento.id.startsWith("cb_")) {
            let casilla: HTMLInputElement = <HTMLInputElement>elemento;

            let disp: Device = new Device();
            disp.id = parseInt(casilla.id.substring(3));
            disp.state = casilla.checked ? 1 : 0;

            this.cambiarEstado(disp);
        } else if (elemento.id.startsWith("rg_")) {
            let control: HTMLInputElement = <HTMLInputElement>elemento;
            let id: number = parseInt(control.id.substring(3));
            let rango: any = this.rangoDelTipo(this.buscarDispositivo(id).type);
            let valor: HTMLElement = document.getElementById("valor_" + id);

            valor.innerHTML = parseFloat(control.value).toFixed(1) + rango.unidad;

            if (object.type == "change") {
                let disp: Device = new Device();
                disp.id = id;
                disp.state = parseFloat(control.value);

                this.cambiarEstado(disp);
            }
        } else if (elemento.id == "btnNuevo") {
            this.abrirFormulario(null);
        } else if (elemento.id.startsWith("btnEditar_")) {
            this.abrirFormulario(this.buscarDispositivo(parseInt(elemento.id.substring(10))));
        } else if (elemento.id.startsWith("btnBorrar_")) {
            this.abrirBorrar(parseInt(elemento.id.substring(10)));
        } else if (elemento.id == "btnGuardar") {
            this.guardarDispositivo();
        } else if (elemento.id == "btnConfirmarBorrar") {
            this.borrarDispositivo();
        } else if (elemento.id == "btnFiltrar") {
            this.abrirFiltro();
        } else if (elemento.id == "btnAplicarFiltro") {
            this.aplicarFiltro();
        }
    }

    handlerResponse(status: number, resultado: string, accion: string = ""): void {

        if (accion == "listar") {
            if (status == 200) {
                this.dispositivos = JSON.parse(resultado);
                this.dibujarLista();
            } else {
                this.mostrarError(status, resultado);
            }
        } else if (accion == "guardar") {
            this.guardando = false;

            if (status == 200) {
                M.toast({ html: 'Dispositivo guardado', classes: 'rounded correcto' });
                this.modalDispositivo.close();

                if (this.filtro != -1 && this.filtro != this.tipoGuardado) {
                    this.filtro = -1;
                    this.actualizarBotonFiltro();
                }

                this.buscarDevices();
            } else {
                this.mostrarError(status, resultado);
            }
        } else if (accion == "borrar") {
            if (status == 200) {
                M.toast({ html: 'Dispositivo borrado', classes: 'rounded correcto' });
                this.modalBorrar.close();
                this.buscarDevices();
            } else {
                this.mostrarError(status, resultado);
            }
        } else if (accion == "estado") {
            if (status == 200) {
                M.toast({ html: 'Estado actualizado', classes: 'rounded correcto' });
            } else {
                this.mostrarError(status, resultado);
                this.buscarDevices();
            }
        }
    }

    private buscarDevices(): void {
        this.fw.ejecutarRequest("GET", "http://localhost:8000/devices/", this, undefined, "listar");
    }

    private dibujarLista(): void {
        let ul: HTMLElement = document.getElementById("dFormulario");
        let visibles: Array<Device> = [];
        let contenido: string = "";

        for (let s of this.dispositivos) {
            if (this.filtro == -1 || s.type == this.filtro) {
                visibles.push(s);
            }
        }

        for (let s of visibles) {
            let item: string = '';

            item += `<div class="col s12 m6 l4">
                       <div class="card">
                         <div class="card-content">
                           <div class="row valign-wrapper">
                             <div class="col s3">`;

            if (s.type == 0) {
                item += `<i class="material-icons small">lightbulb_outline</i>`;
            } else if (s.type == 1) {
                item += `<i class="material-icons small">window</i>`;
            } else if (s.type == 2) {
                item += `<i class="material-icons small">thermostat</i>`;
            } else {
                item += `<i class="material-icons small">wb_incandescent</i>`;
            }

            item += `            </div>
                             <div class="col s9">
                               <span class="card-title truncate">${s.name}</span>
                             </div>
                           </div>
                           <p class="grey-text">${s.description}</p>
                         </div>
                         <div class="card-action">
                           <i class="material-icons right small" id="btnBorrar_${s.id}">delete</i>
                           <i class="material-icons right small" id="btnEditar_${s.id}">edit</i>`;

            if (this.usaDeslizante(s.type)) {
                let rango: any = this.rangoDelTipo(s.type);

                item += `<span id="valor_${s.id}">${s.state.toFixed(1)}${rango.unidad}</span>
                         <div class="range-field">
                            <input type="range" id="rg_${s.id}" min="${rango.min}" max="${rango.max}" step="${rango.paso}" value="${s.state}">
                         </div>`;
            } else {
                item += `<span>${s.state == 1 ? "Encendido" : "Apagado"}</span>
                         <div class="switch">
                            <label>
                            Off
                            <input id="cb_${s.id}" type="checkbox" ${s.state == 1 ? "checked" : ""}>
                            <span class="lever"></span>
                            On
                            </label>
                         </div>`;
            }

            item += `      </div>
                       </div>
                     </div>`;

            contenido += item;
        }

        if (contenido == "") {
            contenido = `<div class="col s12"><p class="center-align">No hay dispositivos de este tipo</p></div>`;
        }

        ul.innerHTML = contenido;

        for (let s of visibles) {
            if (this.usaDeslizante(s.type)) {
                let control: HTMLInputElement = <HTMLInputElement>document.getElementById("rg_" + s.id);
                control.addEventListener("input", this);
                control.addEventListener("change", this);
                M.Range.init(control);
            } else {
                let cbSwitch: HTMLInputElement = <HTMLInputElement>document.getElementById("cb_" + s.id);
                cbSwitch.addEventListener("click", this);
            }

            let btnEditar: HTMLElement = document.getElementById("btnEditar_" + s.id);
            btnEditar.addEventListener("click", this);

            let btnBorrar: HTMLElement = document.getElementById("btnBorrar_" + s.id);
            btnBorrar.addEventListener("click", this);
        }
    }

    private usaDeslizante(tipo: number): boolean {
        return tipo == 2 || tipo == 3;
    }

    private rangoDelTipo(tipo: number): any {
        if (tipo == 2) {
            return { min: 15, max: 30, paso: 0.5, unidad: " °C" };
        }
        return { min: 0, max: 1, paso: 0.1, unidad: "" };
    }

    private buscarDispositivo(id: number): Device {
        for (let s of this.dispositivos) {
            if (s.id == id) {
                return s;
            }
        }
        return null;
    }

    private estadoInicialDelTipo(tipo: number): number {
        return tipo == 2 ? 15 : 0;
    }

    private abrirFormulario(disp: Device): void {
        let iId: HTMLInputElement = <HTMLInputElement>document.getElementById("iId");
        let iNombre: HTMLInputElement = <HTMLInputElement>document.getElementById("iNombre");
        let iDescripcion: HTMLInputElement = <HTMLInputElement>document.getElementById("iDescripcion");
        let titulo: HTMLElement = document.getElementById("tituloModal");

        if (disp == null) {
            titulo.innerHTML = "Nuevo dispositivo";
            iId.value = "";
            iNombre.value = "";
            iDescripcion.value = "";
            this.marcarRadio("iTipo", 0);
        } else {
            titulo.innerHTML = "Editar dispositivo";
            iId.value = disp.id.toString();
            iNombre.value = disp.name;
            iDescripcion.value = disp.description;
            this.marcarRadio("iTipo", disp.type);
        }

        M.updateTextFields();
        this.modalDispositivo.open();
    }

    private abrirFiltro(): void {
        this.marcarRadio("iFiltro", this.filtro);
        this.modalFiltro.open();
    }

    private aplicarFiltro(): void {
        this.filtro = parseInt(this.radioSeleccionado("iFiltro"));

        this.actualizarBotonFiltro();
        this.dibujarLista();
        this.modalFiltro.close();
    }

    private nombreDelTipo(tipo: number): string {
        if (tipo == 0) {
            return "Lamparas";
        } else if (tipo == 1) {
            return "Persianas";
        } else if (tipo == 2) {
            return "Termostatos";
        } else if (tipo == 3) {
            return "Lamparas regulables";
        }
        return "Todos";
    }

    private actualizarBotonFiltro(): void {
        let boton: HTMLElement = document.getElementById("btnFiltrar");

        if (this.filtro == -1) {
            boton.innerHTML = "Filtrar";
        } else {
            boton.innerHTML = "Filtro: " + this.nombreDelTipo(this.filtro);
        }
    }

    private marcarRadio(nombre: string, valor: number): void {
        let opciones: NodeListOf<HTMLElement> = document.getElementsByName(nombre);

        for (let i = 0; i < opciones.length; i++) {
            let radio: HTMLInputElement = <HTMLInputElement>opciones[i];
            radio.checked = radio.value == valor.toString();
        }
    }

    private radioSeleccionado(nombre: string): string {
        let opciones: NodeListOf<HTMLElement> = document.getElementsByName(nombre);

        for (let i = 0; i < opciones.length; i++) {
            let radio: HTMLInputElement = <HTMLInputElement>opciones[i];
            if (radio.checked) {
                return radio.value;
            }
        }
        return "-1";
    }

    private guardarDispositivo(): void {
        if (this.guardando) {
            return;
        }

        let iId: HTMLInputElement = <HTMLInputElement>document.getElementById("iId");
        let iNombre: HTMLInputElement = <HTMLInputElement>document.getElementById("iNombre");
        let iDescripcion: HTMLInputElement = <HTMLInputElement>document.getElementById("iDescripcion");

        if (iNombre.value == "" || iDescripcion.value == "") {
            M.toast({ html: 'Completa el nombre y la descripcion', classes: 'rounded titulo' });
            return;
        }

        let disp: Device = new Device();
        disp.name = iNombre.value;
        disp.description = iDescripcion.value;
        disp.type = parseInt(this.radioSeleccionado("iTipo"));

        this.guardando = true;
        this.tipoGuardado = disp.type;

        if (iId.value == "") {
            this.fw.ejecutarRequest("POST", "http://localhost:8000/devices/", this, disp, "guardar");
        } else {
            disp.id = parseInt(iId.value);

            let anterior: Device = this.buscarDispositivo(disp.id);
            if (anterior != null && anterior.type != disp.type) {
                disp.state = this.estadoInicialDelTipo(disp.type);
            }

            this.fw.ejecutarRequest("PUT", "http://localhost:8000/devices/" + disp.id, this, disp, "guardar");
        }
    }

    private abrirBorrar(id: number): void {
        let disp: Device = this.buscarDispositivo(id);
        let texto: HTMLElement = document.getElementById("textoBorrar");

        this.idParaBorrar = id;
        texto.innerHTML = "Seguro que queres borrar el dispositivo '" + disp.name + "'?";

        this.modalBorrar.open();
    }

    private borrarDispositivo(): void {
        this.fw.ejecutarRequest("DELETE", "http://localhost:8000/devices/" + this.idParaBorrar, this, undefined, "borrar");
    }

    private cambiarEstado(disp: Device): void {
        this.fw.ejecutarRequest("POST", "http://localhost:8000/cambiarEstado", this, disp, "estado");
    }

    private mostrarError(status: number, resultado: string): void {
        let mensaje: string = "Error " + status;

        if (resultado != "") {
            try {
                mensaje = JSON.parse(resultado).mensaje;
            } catch (e) {
                mensaje = "Error " + status;
            }
        }

        M.toast({ html: mensaje, classes: 'rounded titulo' });
    }
}

declare var M;

window.addEventListener("load", () => {
    let miClase: Main = new Main();

    let botonNuevo: HTMLElement = document.getElementById("btnNuevo");
    botonNuevo.addEventListener("click", miClase);

    let btnFiltrar: HTMLElement = document.getElementById("btnFiltrar");
    btnFiltrar.addEventListener("click", miClase);

    let btnAplicarFiltro: HTMLElement = document.getElementById("btnAplicarFiltro");
    btnAplicarFiltro.addEventListener("click", miClase);

    let btnGuardar: HTMLElement = document.getElementById("btnGuardar");
    btnGuardar.addEventListener("click", miClase);

    let btnConfirmarBorrar: HTMLElement = document.getElementById("btnConfirmarBorrar");
    btnConfirmarBorrar.addEventListener("click", miClase);
});
