import { Controller, Get, Post, Delete, Body, Param, Query, HttpCode, HttpStatus, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PublicacionesService } from './publicaciones.service.js';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto.js';
import { MAX_IMAGEN_BYTES } from '../cloudinary/cloudinary.service.js';

//Le avisa a NestJS que todas las rutas que escribamos acá adentro van a empezar con /publicaciones.
@Controller('publicaciones')
export class PublicacionesController {
    //En el constructor inyectamos el servicio PublicacionesService 
    // para poder llamar a las funciones que programamos recién.
    constructor(private readonly publicacionesService: PublicacionesService) { }

    // 1. CREAR PUBLICACIÓN (POST /publicaciones)
    // Devuelve HTTP 201 Created al crearse exitosamente
    //FileInterceptor captura la imagen enviada vía form-data en memoria RAM
    @Post()
    @HttpCode(HttpStatus.CREATED)
    @UseInterceptors(
        FileInterceptor('imagen', {
            storage: memoryStorage(),
            limits: { fileSize: MAX_IMAGEN_BYTES },
        }),
    )
    //Toma el JSON que mandó el frontend, lo pasa por los filtros de crear-publicacion.dto.ts
    //y se lo entrega como parámetro a crear().
    async crear(
        @Body() dto: CrearPublicacionDto,
        @UploadedFile() archivo?: Express.Multer.File,
    ) {
        return this.publicacionesService.crear(dto, archivo);
    }


    // 2. LISTAR PUBLICACIONES (GET /publicaciones?limit=10&offset=0&orden=fecha&autor=id)
    @Get()
    async obtenerTodas(
        @Query('limit') limit?: number,
        @Query('offset') offset?: number,
        @Query('orden') orden?: 'fecha' | 'likes',
        @Query('autor') autor?: string,
    ) {
        return this.publicacionesService.obtenerTodas(limit, offset, orden, autor);
    }


    // Obtener una publicación individual por ID (para verla grande en el detalle)
    @Get(':id')
    async obtenerPorId(@Param('id') id: string) {
        return this.publicacionesService.obtenerPorId(id);
    }

    // 3. DAR Y QUITAR LIKE (POST y DELETE /publicaciones/:id/like)
    // Atiende tanto por POST como por DELETE 
    @Post(':id/like')
    darLike(
        @Param('id') id: string,
        @Body('usuario_id') usuario_id?: string,
        @Body('usuarioId') usuarioId?: string,
    ) {
        return this.publicacionesService.darLike(id, usuarioId || usuario_id || '');
    }
    @Delete(':id/like')
    quitarLike(
        @Param('id') id: string,
        @Body('usuario_id') usuario_id?: string,
        @Body('usuarioId') usuarioId?: string,
    ) {
        return this.publicacionesService.quitarLike(id, usuarioId || usuario_id || '');
    }



    // 4. BAJA LÓGICA (DELETE /publicaciones/:id)
    // El rol de administrador se comprueba directamente en el servidor buscando el usuario por su ID
    @Delete(':id')
    async eliminar(
        @Param('id') id: string,
        @Body('usuarioId') usuarioId?: string,
        @Body('usuario_id') usuario_id?: string,
    ) {
        return this.publicacionesService.eliminar(id, usuarioId || usuario_id || '');
    }
}