import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PublicacionesController } from './publicaciones.controller.js';
import { PublicacionesService } from './publicaciones.service.js';
import { Publicacion, PublicacionSchema } from './schemas/publicacion.schema.js';

@Module({
  imports: [
    //le avisamos a NestJs y mongoo q este nuevo modelo existe
    //Conectar el Esquema con Mongoose
    MongooseModule.forFeature([
      { name: Publicacion.name, schema: PublicacionSchema },
    ]),
  ],
  controllers: [PublicacionesController],
  providers: [PublicacionesService],
  //hace públicos los servicios y modelos de este módulo para que otros módulos de la aplicación puedan inyectarlos y utilizarlos.
  exports: [PublicacionesService],
})
export class PublicacionesModule { }