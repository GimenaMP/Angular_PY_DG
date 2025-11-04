import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClienteService } from '../../services/cliente.service';
import { Cliente, ESTATUS_CREDITO, EstatusCredito } from '../../models/cliente.model';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './clientes.component.html',
  styleUrl: './clientes.component.css'
})
export class ClientesComponent implements OnInit {
  clientes = signal<Cliente[]>([]);
  filteredClientes = signal<Cliente[]>([]);
  showForm = signal(false);
  editMode = signal(false);
  loading = signal(false);
  error = signal('');
  searchTerm = signal('');
  private editingNit: string | null = null;

  estatusOptions = ESTATUS_CREDITO;

  currentCliente: Cliente = this.getEmptyCliente();

  constructor(private clienteService: ClienteService) {}

  ngOnInit(): void {
    this.loadClientes();
  }

  loadClientes(): void {
    this.loading.set(true);
    this.clienteService.getAll().subscribe({
      next: (data) => {
        this.clientes.set(data);
        this.filteredClientes.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.message || 'Error al cargar clientes');
        this.loading.set(false);
      }
    });
  }

  onSearch(): void {
    const term = this.searchTerm().toLowerCase();
    if (!term) {
      this.filteredClientes.set(this.clientes());
      return;
    }

    const filtered = this.clientes().filter(c =>
      c.nit.toLowerCase().includes(term) ||
      c.nombre.toLowerCase().includes(term) ||
      c.correoElectronico.toLowerCase().includes(term)
    );
    this.filteredClientes.set(filtered);
  }

  openForm(cliente?: Cliente): void {
    if (cliente) {
      this.currentCliente = { ...cliente };
      this.editMode.set(true);
      this.editingNit = cliente.nit;
    } else {
      this.currentCliente = this.getEmptyCliente();
      this.editMode.set(false);
      this.editingNit = null;
    }
    this.showForm.set(true);
    this.error.set('');
  }

  closeForm(): void {
    this.showForm.set(false);
    this.currentCliente = this.getEmptyCliente();
    this.error.set('');
    this.editingNit = null;
  }

  onSubmit(): void {
    if (!this.validateCliente()) {
      return;
    }

    this.loading.set(true);
    const operation = this.editMode() 
      ? this.clienteService.update(this.editingNit ?? this.currentCliente.nit, this.currentCliente)
      : this.clienteService.create(this.currentCliente);

    operation.subscribe({
      next: () => {
        this.loadClientes();
        this.closeForm();
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  deleteCliente(cliente: Cliente): void {
    if (!confirm(`¿Está seguro de eliminar el cliente ${cliente.nombre}?`)) {
      return;
    }

    this.clienteService.delete(cliente.nit).subscribe({
      next: () => {
        this.loadClientes();
      },
      error: (err) => {
        alert('Error al eliminar cliente: ' + err.message);
      }
    });
  }

  private validateCliente(): boolean {
    if (!this.currentCliente.nit || !this.currentCliente.nombre || 
        !this.currentCliente.direccion || !this.currentCliente.correoElectronico) {
      this.error.set('Todos los campos son obligatorios');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.currentCliente.correoElectronico)) {
      this.error.set('El correo electrónico no es válido');
      return false;
    }

    return true;
  }

  private getEmptyCliente(): Cliente {
    return {
      nit: '',
      nombre: '',
      direccion: '',
      correoElectronico: '',
      estatusCredito: 'C'
    };
  }

  getEstatusCreditoInfo(codigo: EstatusCredito) {
    return ESTATUS_CREDITO.find(e => e.codigo === codigo);
  }
}
