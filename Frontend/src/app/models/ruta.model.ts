export interface Ruta {
  id?: number;
  nombre: string;
  descripcion: string;
  clientesOrdenados: ClienteRuta[];
  tiempoTotalPlanificado?: number; // en minutos
  distanciaTotal?: number; // en km
  fechaCreacion: Date;
  dpiVendedor?: string;
  fecha?: string;
  kilometrosEstimados?: number;
  tiempoPlanificadoMin?: number;
  tiempoRealMin?: number;
  resultadoGlobal?: string;
}

export interface ClienteRuta {
  orden: number;
  clienteId?: number;
  clienteNit?: string;
  clienteNombre: string;
  distanciaAlSiguiente?: number; // en km
  tiempoEstimadoVisita: number; // en minutos (60-120)
}

export interface RecorridoReal {
  id?: number;
  rutaId: number;
  vendedorId: number;
  fechaInicio: Date;
  fechaFin?: Date;
  registrosClientes: RegistroClienteRecorrido[];
  tiempoTotalReal?: number; // en minutos
}

export interface RegistroClienteRecorrido {
  clienteId?: number;
  clienteNit?: string;
  horaLlegada: Date;
  horaSalida: Date;
  tiempoReal: number; // en minutos
  tiempoPlanificado: number; // en minutos
  observaciones?: string;
}

export interface ComparacionTiempos {
  rutaId: number;
  rutaNombre: string;
  tiempoPlanificado: number;
  tiempoReal: number;
  diferencia: number;
  porcentajeCumplimiento: number;
}
