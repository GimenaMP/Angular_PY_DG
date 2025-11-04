import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VendedorService } from '../../services/vendedor.service';
import { Vendedor } from '../../models/vendedor.model';

@Component({
  selector: 'app-vendedores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Gestión de Vendedores</h1>
          <p>Administre vendedores y su rendimiento</p>
        </div>
        <button class="btn btn-primary" (click)="openForm()">➕ Nuevo Vendedor</button>
      </div>

      @if (loading()) {
        <div class="loading">Cargando vendedores...</div>
      } @else {
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>DPI</th>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th>Nivel Éxito</th>
                <th>Sueldo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (vendedor of vendedores(); track vendedor.dpi) {
                <tr>
                  <td>{{ vendedor.dpi }}</td>
                  <td>{{ vendedor.nombre }}</td>
                  <td>{{ vendedor.correoElectronico }}</td>
                  <td>{{ vendedor.telefono }}</td>
                  <td><span class="badge badge-{{vendedor.nivelExito}}">{{ vendedor.nivelExito }}</span></td>
                  <td>Q {{ vendedor.sueldo.toFixed(2) }}</td>
                  <td>
                    <button class="btn-icon" (click)="openForm(vendedor)">✏️</button>
                    <button class="btn-icon" (click)="deleteVendedor(vendedor)">🗑️</button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="empty-message">No se encontraron vendedores</td></tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (showForm()) {
        <div class="modal-overlay" (click)="closeForm()">
          <div class="modal-content" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editMode() ? 'Editar Vendedor' : 'Nuevo Vendedor' }}</h2>
              <button class="close-btn" (click)="closeForm()">✕</button>
            </div>
            <form (ngSubmit)="onSubmit()" class="form">
              <div class="form-row">
                <div class="form-group">
                  <label>DPI *</label>
                  <input type="text" [(ngModel)]="currentVendedor.dpi" name="dpi" maxlength="13" required/>
                </div>
                <div class="form-group">
                  <label>Nombre *</label>
                  <input type="text" [(ngModel)]="currentVendedor.nombre" name="nombre" maxlength="50" required/>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Correo *</label>
                  <input type="email" [(ngModel)]="currentVendedor.correoElectronico" name="email" required/>
                </div>
                <div class="form-group">
                  <label>Teléfono *</label>
                  <input type="text" [(ngModel)]="currentVendedor.telefono" name="telefono" required/>
                </div>
              </div>
              <div class="form-group">
                <label>Nivel de Éxito *</label>
                <select [(ngModel)]="currentVendedor.nivelExito" name="nivel" required>
                  <option value="alto">Alto</option>
                  <option value="medio">Medio</option>
                  <option value="bajo">Bajo</option>
                </select>
              </div>
              <div class="form-group">
                <label>Sueldo *</label>
                <input type="number" [(ngModel)]="currentVendedor.sueldo" name="sueldo" step="0.01" required/>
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
  styles: [`
    @import '../clientes/clientes.component.css';
    .badge-alto { background: #d4edda; color: #155724; }
    .badge-medio { background: #fff3cd; color: #856404; }
    .badge-bajo { background: #f8d7da; color: #721c24; }
  `]
})
export class VendedoresComponent implements OnInit {
  vendedores = signal<Vendedor[]>([]);
  showForm = signal(false);
  editMode = signal(false);
  loading = signal(false);
  error = signal('');
  currentVendedor: Vendedor = this.getEmptyVendedor();

  private editingDpi: string | null = null;

  constructor(private vendedorService: VendedorService) {}

  ngOnInit(): void {
    this.loadVendedores();
  }

  loadVendedores(): void {
    this.loading.set(true);
    this.vendedorService.getAll().subscribe({
      next: (data) => {
        this.vendedores.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  openForm(vendedor?: Vendedor): void {
    if (vendedor) {
      this.currentVendedor = { ...vendedor };
      this.editMode.set(true);
      this.editingDpi = vendedor.dpi;
    } else {
      this.currentVendedor = this.getEmptyVendedor();
      this.editMode.set(false);
      this.editingDpi = null;
    }
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.error.set('');
    this.editingDpi = null;
  }

  onSubmit(): void {
    this.loading.set(true);
    const pk = this.editingDpi ?? this.currentVendedor.dpi;
    const operation = this.editMode() 
      ? this.vendedorService.update(pk, this.currentVendedor)
      : this.vendedorService.create(this.currentVendedor);
    
    operation.subscribe({
      next: () => {
        this.loadVendedores();
        this.closeForm();
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  deleteVendedor(vendedor: Vendedor): void {
    if (confirm(`¿Eliminar vendedor ${vendedor.nombre}?`)) {
  this.vendedorService.delete(vendedor.dpi).subscribe({
        next: () => this.loadVendedores(),
        error: (err) => alert('Error: ' + err.message)
      });
    }
  }

  private getEmptyVendedor(): Vendedor {
    return { nombre: '', dpi: '', correoElectronico: '', telefono: '', nivelExito: 'medio', sueldo: 0 };
  }
}
