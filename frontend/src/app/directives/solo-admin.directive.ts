import { Directive, inject, TemplateRef, ViewContainerRef, effect } from '@angular/core';
import { AuthService } from '../services/auth';

@Directive({
    selector: '[appSoloAdmin]',
    standalone: true,
})
export class SoloAdminDirective {

    private readonly authService = inject(AuthService);
    private readonly templateRef = inject(TemplateRef<any>);
    private readonly vcr = inject(ViewContainerRef);

    constructor() {
        // Escucha reactivamente la Signal del usuario actual
        effect(() => {
            const usuario = this.authService.usuarioActual();
            const esAdmin = usuario?.perfil === 'administrador';

            this.vcr.clear();
            if (esAdmin) {
                this.vcr.createEmbeddedView(this.templateRef);
            }
        });
    }
}