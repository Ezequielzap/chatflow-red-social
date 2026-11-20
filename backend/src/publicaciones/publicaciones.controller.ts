import { Controller, Get, Post, Delete, Body, Param, Query, HttpCode, HttpStatus, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PublicacionesService } from './publicaciones.service.js';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto.js';
import { MAX_IMAGEN_BYTES } from '../cloudinary/cloudinary.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator.js';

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
    @UseGuards(JwtAuthGuard)
    @HttpCode(HttpStatus.CREATED)
    @UseInterceptors(
        FileInterceptor('imagen', { storage: memoryStorage(), limits: { fileSize: MAX_IMAGEN_BYTES }, }),
    )
    //Toma el JSON que mandó el frontend, lo pasa por los filtros de crear-publicacion.dto.ts
    //y se lo entrega como parámetro a crear().
    async crear(
        @UsuarioActual('sub') usuarioId: string,
        @Body() dto: CrearPublicacionDto,
        @UploadedFile() archivo?: Express.Multer.File,
    ) {
        dto.autor = usuarioId; // Sobrescribe cualquier dato del body con el ID real del token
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
    @UseGuards(JwtAuthGuard)
    darLike(
        @Param('id') id: string,
        @UsuarioActual('sub') usuarioId: string,
    ) {
        return this.publicacionesService.darLike(id, usuarioId);
    }
    @Delete(':id/like')
    @UseGuards(JwtAuthGuard)
    quitarLike(
        @Param('id') id: string,
        @UsuarioActual('sub') usuarioId: string,
    ) {
        return this.publicacionesService.quitarLike(id, usuarioId);
    }



    // 4. BAJA LÓGICA (DELETE /publicaciones/:id)
    // El rol de administrador se comprueba directamente en el servidor buscando el usuario por su ID
    @Delete(':id')
    @UseGuards(JwtAuthGuard)
    async eliminar(
        @Param('id') id: string,
        @UsuarioActual('sub') usuarioId: string,
    ) {
        return this.publicacionesService.eliminar(id, usuarioId);
    }
}