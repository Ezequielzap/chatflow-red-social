import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  templateUrl: './modal.html',
  styleUrl: './modal.css',
})

export class Modal {

  // Inputs reactivos
  titulo = input<string>('Aviso');
  mensaje = input<string>('');
  tipo = input<'error' | 'exito' | 'info'>('info');
  visible = input<boolean>(false);
  // Evento que avisa al padre cuando se cierra
  cerrar = output<void>();
  onCerrar(): void {
    this.cerrar.emit();
  }
}
