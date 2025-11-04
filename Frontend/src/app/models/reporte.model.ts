export interface ReporteConfig {
  tipo: TipoReporte;
  fechaInicio?: Date;
  fechaFin?: Date;
  filtros?: any;
}

export type TipoReporte = 
  | 'clientes' 
  | 'productos' 
  | 'rutas' 
  | 'vendedores'
  | 'ventas'
  | 'historial'
  | 'historial-ventas'
  | 'comparacion'
  | 'comparacion-tiempos';

export interface ReporteResponse {
  nombreArchivo: string;
  urlDescarga: string;
  fechaGeneracion: Date;
  uuid?: string;
  mensaje?: string;
}
