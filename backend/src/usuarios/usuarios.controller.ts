import { Controller, Get, Post, Delete, Param, Body, UseGuards, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { UsuariosService } from './usuarios.service.js';
import { CrearUsuarioAdminDto } from './dto/crear-usuario-admin.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guards/admin.guard.js';
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator.js';

@Controller('usuarios')
@UseGuards(JwtAuthGuard, AdminGuard) // Todo el controlador queda protegido exclusivamente para Administradores
export class UsuariosController {
    constructor(private readonly usuariosService: UsuariosService) { }

    // 1. LISTADO DE USUARIOS (GET /usuarios)
    @Get()
    async listarTodos() {
        return this.usuariosService.findAll();
    }

    // 2. ALTA DE USUARIO CON ROL (POST /usuarios)
    @Post()
    @HttpCode(HttpStatus.CREATED)
    async crear(@Body() dto: CrearUsuarioAdminDto) {
        return this.usuariosService.crearDesdeAdmin(dto);
    }

    // 3. BAJA LÓGICA (DELETE /usuarios/:id)
    @Delete(':id')
    async deshabilitar(
        @Param('id') id: string,
        @UsuarioActual('sub') adminId: string,
    ) {
        if (id === adminId) {
            throw new BadRequestException('No podés deshabilitar tu propia cuenta de administrador');
        }
        return this.usuariosService.deshabilitar(id);
    }

    // 4. ALTA LÓGICA / REHABILITAR (POST /usuarios/:id/habilitar)
    @Post(':id/habilitar')
    @HttpCode(HttpStatus.OK)
    async habilitar(@Param('id') id: string) {
        return this.usuariosService.habilitar(id);
    }
}