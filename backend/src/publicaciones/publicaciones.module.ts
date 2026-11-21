import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PublicacionesController } from './publicaciones.controller.js';
import { ComentariosController } from './comentarios.controller.js';
import { PublicacionesService } from './publicaciones.service.js';
import { Publicacion, PublicacionSchema } from './schemas/publicacion.schema.js';
import { CloudinaryModule } from '../cloudinary/cloudinary.module.js';
import { Usuario, UsuarioSchema } from '../usuarios/schemas/usuario.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { EstadisticasController } from './estadisticas.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Publicacion.name, schema: PublicacionSchema },
      { name: Usuario.name, schema: UsuarioSchema },
    ]),
    CloudinaryModule,
    AuthModule
  ],
  controllers: [PublicacionesController, ComentariosController,EstadisticasController],
  providers: [PublicacionesService],
  //  //hace públicos los servicios y modelos de este módulo para que otros módulos de la aplicación puedan inyectarlos y utilizarlos.
  exports: [PublicacionesService],
})
export class PublicacionesModule { }

