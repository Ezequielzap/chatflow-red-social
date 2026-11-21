import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { PublicacionesService } from './publicaciones.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guards/admin.guard.js';

@Controller('estadisticas')
@UseGuards(JwtAuthGuard, AdminGuard) // Protegido exclusivamente para Administradores
export class EstadisticasController {
    
    constructor(private readonly publicacionesService: PublicacionesService) { }

    // 1. GET /estadisticas/publicaciones-por-usuario?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
    @Get('publicaciones-por-usuario')
    async publicacionesPorUsuario(
        @Query('desde') desde?: string,
        @Query('hasta') hasta?: string,
    ) {
        return this.publicacionesService.estadisticasPublicacionesPorUsuario(desde, hasta);
    }

    // 2. GET /estadisticas/comentarios-totales?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
    @Get('comentarios-totales')
    async comentariosTotales(
        @Query('desde') desde?: string,
        @Query('hasta') hasta?: string,
    ) {
        return this.publicacionesService.estadisticasComentariosTotales(desde, hasta);
    }

    // 3. GET /estadisticas/comentarios-por-publicacion?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
    @Get('comentarios-por-publicacion')
    async comentariosPorPublicacion(
        @Query('desde') desde?: string,
        @Query('hasta') hasta?: string,
    ) {
        return this.publicacionesService.estadisticasComentariosPorPublicacion(desde, hasta);
    }
}