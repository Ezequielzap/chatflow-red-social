import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'tiempoRelativo',
    standalone: true,
})
export class TiempoRelativoPipe implements PipeTransform {

    transform(fechaValor: string | Date | undefined | null): string {

        if (!fechaValor) return '';

        const fecha = new Date(fechaValor);
        const ahora = new Date();
        const diferenciaMs = ahora.getTime() - fecha.getTime();

        // Si la fecha es a futuro o inválida
        if (diferenciaMs < 0 || isNaN(diferenciaMs)) return 'Recién';

        const segundos = Math.floor(diferenciaMs / 1000);
        const minutos = Math.floor(segundos / 60);
        const horas = Math.floor(minutos / 60);
        const dias = Math.floor(horas / 24);

        if (segundos < 60) return 'hace un momento';
        if (minutos === 1) return 'hace 1 minuto';
        if (minutos < 60) return `hace ${minutos} minutos`;
        if (horas === 1) return 'hace 1 hora';
        if (horas < 24) return `hace ${horas} horas`;
        if (dias === 1) return 'hace 1 día';
        if (dias < 30) return `hace ${dias} días`;

        // Si pasaron más de 30 días, muestra fecha estándar
        return fecha.toLocaleDateString();
    }
}