interface ResponseListener{
  handlerResponse(status: number, resultado: string, accion?: string): void;
}