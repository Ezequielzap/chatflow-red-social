import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { LoginDto } from './dto/login.dto.js';

@Controller('auth')
export class AuthController {

    constructor(private readonly authService: AuthService) { }

    //DEFINIMOS LOS ENDPOINTS

    //POST http://localhost:3000/auth/registro
    @Post('registro')
    registro(@Body() dto: RegistroDto) {
        return this.authService.registro(dto);
    }

    //POST http://localhost:3000/auth/login
    @HttpCode(HttpStatus.OK)
    @Post('login')
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }
}
