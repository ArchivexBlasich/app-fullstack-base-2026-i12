class FrameWork{

  public ejecutarRequest(metodo: string, url: string, listener: ResponseListener, data?: any, accion?: string) {
    let consulta = new XMLHttpRequest();

    
    consulta.onreadystatechange = () => {
      if (consulta.readyState == 4) {
        listener.handlerResponse(consulta.status, consulta.responseText, accion);
      }
    };
    consulta.open(metodo, url, true);
    if (metodo == "POST" || metodo == "PUT") {
      consulta.setRequestHeader("Content-Type", "application/json");
      consulta.send(JSON.stringify(data));
    } else {
      consulta.send();  
    }
    
  }
}
