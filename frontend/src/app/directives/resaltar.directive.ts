import { Directive, ElementRef, HostListener, inject, Renderer2 } from '@angular/core';

@Directive({
    selector: '[appResaltar]',
    standalone: true,
})
export class ResaltarDirective {

    private readonly el = inject(ElementRef);
    private readonly renderer = inject(Renderer2);

    constructor() {
        this.renderer.setStyle(this.el.nativeElement, 'transition', 'all 0.25s ease');
    }

    @HostListener('mouseenter')
    onMouseEnter(): void {
        this.renderer.setStyle(this.el.nativeElement, 'transform', 'translateY(-3px)');
        this.renderer.setStyle(this.el.nativeElement, 'box-shadow', '0 12px 24px -5px rgba(59, 130, 246, 0.2)');
        this.renderer.setStyle(this.el.nativeElement, 'border-color', '#3b82f6');
    }

    @HostListener('mouseleave')
    onMouseLeave(): void {
        this.renderer.removeStyle(this.el.nativeElement, 'transform');
        this.renderer.removeStyle(this.el.nativeElement, 'box-shadow');
        this.renderer.removeStyle(this.el.nativeElement, 'border-color');
    }
}