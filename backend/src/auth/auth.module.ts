import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { CloudinaryModule } from '../cloudinary/cloudinary.module.js';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@Module({

  imports: [UsuariosModule, CloudinaryModule, JwtModule.register({
    secret: process.env.JWT_SECRET!,
    //tiempo en la cuenta
    signOptions: { expiresIn: '15m' },
  })],

  controllers: [AuthController],
  providers: [AuthService,JwtAuthGuard],
  exports: [AuthService, JwtModule, JwtAuthGuard]
})
export class AuthModule { }
