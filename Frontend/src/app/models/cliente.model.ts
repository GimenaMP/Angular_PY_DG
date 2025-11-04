export interface Cliente {
  id?: number;
  nit: string;
  nombre: string;
  direccion: string;
  correoElectronico: string;
  estatusCredito: EstatusCredito;
  historialCompras?: Compra[];
}

export type EstatusCredito = 'A+' | 'A' | 'B' | 'C';

export interface EstatusCreditoInfo {
  codigo: EstatusCredito;
  descripcion: string;
  diasCredito: number;
}

export const ESTATUS_CREDITO: EstatusCreditoInfo[] = [
  { codigo: 'A+', descripcion: '180 días de crédito', diasCredito: 180 },
  { codigo: 'A', descripcion: '90 días de crédito', diasCredito: 90 },
  { codigo: 'B', descripcion: '15 días de crédito', diasCredito: 15 },
  { codigo: 'C', descripcion: 'Al contado', diasCredito: 0 }
];

export interface Compra {
  id: number;
  fecha: Date;
  total: number;
  productos: string[];
}
