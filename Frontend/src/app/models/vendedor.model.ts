export interface Vendedor {
  id?: number;
  nombre: string;
  dpi: string;
  correoElectronico: string;
  telefono: string;
  nivelExito: NivelExito;
  sueldo: number;
  nivelExitoPorcentaje?: number;
  historialRutas?: AsignacionRuta[];
}

export type NivelExito = 'alto' | 'medio' | 'bajo';

export interface AsignacionRuta {
  id: number;
  rutaId: number;
  rutaNombre: string;
  fechaAsignacion: Date;
  fechaFinalizacion?: Date;
  nivelExitoAlcanzado?: NivelExito;
}

export interface RegistroVisita {
  id?: number;
  vendedorId: number;
  clienteId: number;
  clienteNombre: string;
  fecha: Date;
  resultado: ResultadoVisita;
  productosEntregados?: ProductoEntregado[];
  evidenciaFoto?: string;
  notas?: string;
}

export type ResultadoVisita = 'venta-realizada' | 'no-concretada' | 'pendiente';

export interface ProductoEntregado {
  productoId: number;
  productoNombre: string;
  cantidad: number;
}
