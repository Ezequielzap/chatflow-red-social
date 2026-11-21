import { Directive, ElementRef, HostListener, inject, input } from '@angular/core';

@Directive({
    selector: 'img[appImgFallback]',
    standalone: true,
})
export class ImgFallbackDirective {

    private readonly el = inject(ElementRef<HTMLImageElement>);

    // Permite pasar una URL personalizada de respaldo o usa un avatar estándar
    fallbackUrl = input<string>('https://cdn-icons-png.flaticon.com/512/847/847969.png');

    @HostListener('error')
    onError(): void {
        const img = this.el.nativeElement;
        // Si la imagen falla o da 404, la reemplaza por la imagen segura por defecto
        if (img.src !== this.fallbackUrl()) {
            img.src = this.fallbackUrl();
        }
    }
}