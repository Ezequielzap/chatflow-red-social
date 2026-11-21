import { Module, forwardRef } from '@nestjs/common';
import { UsuariosService } from './usuarios.service.js';
import { UsuariosController } from './usuarios.controller.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Usuario, UsuarioSchema } from './schemas/usuario.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  //Conectar el Esquema con Mongoose
  imports: [
    MongooseModule.forFeature([{ name: Usuario.name, schema: UsuarioSchema }]),
    forwardRef(() => AuthModule), // Conecta con AuthModule para usar JwtAuthGuard y AdminGuard
  ], 
  controllers: [UsuariosController],
  providers: [UsuariosService],
  //hace públicos los servicios y modelos de este módulo para que otros módulos de la aplicación puedan inyectarlos y utilizarlos.
  exports: [UsuariosService, MongooseModule]
})
export class UsuariosModule { }
