import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'recortarTexto',
    standalone: true,
})
export class RecortarTextoPipe implements PipeTransform {

    transform(texto: string | undefined | null, limite: number = 80, sufijo: string = '...'): string {
        if (!texto) return '';
        if (texto.length <= limite) return texto;

        return texto.slice(0, limite).trim() + sufijo;
    }
}