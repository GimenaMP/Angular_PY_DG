import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductoService } from '../../services/producto.service';
import { Producto, PRESENTACIONES } from '../../models/producto.model';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Gestión de Productos</h1>
          <p>Administre el catálogo de productos</p>
        </div>
        <button class="btn btn-primary" (click)="openForm()">➕ Nuevo Producto</button>
      </div>

      <div class="search-section">
        <input type="text" placeholder="Buscar por código o descripción..." [(ngModel)]="searchTerm" (input)="onSearch()" class="search-input"/>
      </div>

      @if (loading()) {
        <div class="loading">Cargando productos...</div>
      } @else {
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Descripción</th>
                <th>Color</th>
                <th>Precio</th>
                <th>Presentación</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (producto of filteredProductos(); track producto.codigo) {
                <tr>
                  <td>{{ producto.codigo }}</td>
                  <td>{{ producto.descripcion }}</td>
                  <td>{{ producto.color }}</td>
                  <td>Q {{ producto.precioUnitario.toFixed(2) }}</td>
                  <td><span class="badge">{{ producto.presentacion }}</span></td>
                  <td>
                    <button class="btn-icon" (click)="openForm(producto)">✏️</button>
                    <button class="btn-icon" (click)="deleteProducto(producto)">🗑️</button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty-message">No se encontraron productos</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (showForm()) {
        <div class="modal-overlay" (click)="closeForm()">
          <div class="modal-content" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editMode() ? 'Editar Producto' : 'Nuevo Producto' }}</h2>
              <button class="close-btn" (click)="closeForm()">✕</button>
            </div>
            <form (ngSubmit)="onSubmit()" class="form">
              <div class="form-row">
                <div class="form-group">
                  <label>Código *</label>
                  <input type="text" [(ngModel)]="currentProducto.codigo" name="codigo" required/>
                </div>
                <div class="form-group">
                  <label>Precio Unitario *</label>
                  <input type="number" [(ngModel)]="currentProducto.precioUnitario" name="precio" step="0.01" required/>
                </div>
              </div>
              <div class="form-group">
                <label>Descripción *</label>
                <input type="text" [(ngModel)]="currentProducto.descripcion" name="descripcion" required/>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Color *</label>
                  <input type="text" [(ngModel)]="currentProducto.color" name="color" required/>
                </div>
                <div class="form-group">
                  <label>Presentación *</label>
                  <select [(ngModel)]="currentProducto.presentacion" name="presentacion" required>
                    @for (pres of presentaciones; track pres.value) {
                      <option [value]="pres.value">{{ pres.label }}</option>
                    }
                  </select>
                </div>
              </div>
              @if (error()) {
                <div class="error-message">{{ error() }}</div>
              }
              <div class="form-actions">
                <button type="button" class="btn btn-secondary" (click)="closeForm()">Cancelar</button>
                <button type="submit" class="btn btn-primary" [disabled]="loading()">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`@import '../clientes/clientes.component.css';`]
})
export class ProductosComponent implements OnInit {
  productos = signal<Producto[]>([]);
  filteredProductos = signal<Producto[]>([]);
  showForm = signal(false);
  editMode = signal(false);
  loading = signal(false);
  error = signal('');
  searchTerm = '';
  presentaciones = PRESENTACIONES;
  currentProducto: Producto = this.getEmptyProducto();

  private editingCodigo: string | null = null;

  constructor(private productoService: ProductoService) {}

  ngOnInit(): void {
    this.loadProductos();
  }

  loadProductos(): void {
    this.loading.set(true);
    this.productoService.getAll().subscribe({
      next: (data) => {
        this.productos.set(data);
        this.filteredProductos.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Error al cargar productos');
        this.loading.set(false);
      }
    });
  }

  onSearch(): void {
    const term = this.searchTerm.toLowerCase();
    const filtered = term ? this.productos().filter(p =>
      p.codigo.toLowerCase().includes(term) || p.descripcion.toLowerCase().includes(term)
    ) : this.productos();
    this.filteredProductos.set(filtered);
  }

  openForm(producto?: Producto): void {
    if (producto) {
      this.currentProducto = { ...producto };
      this.editMode.set(true);
      this.editingCodigo = producto.codigo;
    } else {
      this.currentProducto = this.getEmptyProducto();
      this.editMode.set(false);
      this.editingCodigo = null;
    }
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.error.set('');
    this.editingCodigo = null;
  }

  onSubmit(): void {
    this.loading.set(true);
    const operation = this.editMode() 
      ? this.productoService.update(this.editingCodigo ?? this.currentProducto.codigo, this.currentProducto)
      : this.productoService.create(this.currentProducto);
    
    operation.subscribe({
      next: () => {
        this.loadProductos();
        this.closeForm();
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  deleteProducto(producto: Producto): void {
    if (confirm(`¿Eliminar ${producto.descripcion}?`)) {
      this.productoService.delete(producto.codigo).subscribe({
        next: () => this.loadProductos(),
        error: (err) => alert('Error: ' + err.message)
      });
    }
  }

  private getEmptyProducto(): Producto {
    return { codigo: '', descripcion: '', color: '', precioUnitario: 0, presentacion: 'individual' };
  }
}
