import { Module } from '@nestjs/common';
import { UsuariosService } from './usuarios.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Usuario, UsuarioSchema } from './schemas/usuario.schema.js';

@Module({
  //Conectar el Esquema con Mongoose
  imports: [MongooseModule.forFeature([{name:Usuario.name, schema:UsuarioSchema}])],
  providers: [UsuariosService],
  //hace públicos los servicios y modelos de este módulo para que otros módulos de la aplicación puedan inyectarlos y utilizarlos.
  exports:[UsuariosService,MongooseModule]
})
export class UsuariosModule {}
