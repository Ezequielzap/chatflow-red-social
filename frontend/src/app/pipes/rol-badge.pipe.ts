import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'rolBadge',
  standalone: true,
})
export class RolBadgePipe implements PipeTransform {
    
  transform(perfil: string | undefined | null): string {
    if (!perfil) return 'USUARIO';

    return perfil === 'administrador'
      ? 'ADMINISTRADOR'
      : 'USUARIO REGULAR';
  }
}