export interface Producto {
  id?: number;
  codigo: string;
  descripcion: string;
  color: string;
  precioUnitario: number;
  presentacion: Presentacion;
}

export type Presentacion = 'docena' | 'individual';

export const PRESENTACIONES: { value: Presentacion; label: string }[] = [
  { value: 'docena', label: 'Docena' },
  { value: 'individual', label: 'Individual' }
];
