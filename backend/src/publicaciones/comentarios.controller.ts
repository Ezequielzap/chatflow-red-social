import { Controller, Get, Post, Put, Param, Body, Query, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { PublicacionesService } from './publicaciones.service.js';
import { CrearComentarioDto } from './dto/crear-comentario.dto.js';
import { EditarComentarioDto } from './dto/editar-comentario.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator.js';

// Controlador dedicado a gestionar los comentarios de las publicaciones
// Atiende en la ruta base: /publicaciones/:publicacionId/comentarios

@Controller('publicaciones/:publicacionId/comentarios')
export class ComentariosController {

    constructor(private readonly publicacionesService: PublicacionesService) { }

    // 1. AGREGAR COMENTARIO (POST /publicaciones/:publicacionId/comentarios)
    // Agrega un nuevo comentario junto con el usuario y la fecha
    @Post()
    @UseGuards(JwtAuthGuard)
    @HttpCode(HttpStatus.CREATED)
    async agregarComentario(
        @Param('publicacionId') publicacionId: string,
        @UsuarioActual('sub') usuarioId: string,
        @Body() dto: CrearComentarioDto,
    ) {
        dto.usuarioId = usuarioId;
        return this.publicacionesService.agregarComentario(publicacionId, dto);
    }

    // 2. LISTAR COMENTARIOS PAGINADOS (GET /publicaciones/:publicacionId/comentarios)
    // Devuelve los comentarios ordenados de más recientes a más antiguos, con soporte de limit y offset
    @Get()
    async obtenerComentarios(
        @Param('publicacionId') publicacionId: string,
        @Query('limit') limit?: number,
        @Query('offset') offset?: number,
    ) {
        return this.publicacionesService.obtenerComentarios(publicacionId, limit, offset);
    }

    // 3. EDITAR COMENTARIO (PUT /publicaciones/:publicacionId/comentarios/:comentarioId)
    // Modifica el mensaje y setea modificado: true (solo si es el autor)
    @Put(':comentarioId')
    @UseGuards(JwtAuthGuard)
    async editarComentario(
        @Param('publicacionId') publicacionId: string,
        @Param('comentarioId') comentarioId: string,
        @UsuarioActual('sub') usuarioId: string,
        @Body() dto: EditarComentarioDto,
    ) {
        dto.usuarioId = usuarioId;
        return this.publicacionesService.editarComentario(publicacionId, comentarioId, dto);
    }
}