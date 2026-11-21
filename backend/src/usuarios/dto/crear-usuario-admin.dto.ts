import { IsNotEmpty, IsString, IsEmail, MinLength, IsIn, IsOptional } from 'class-validator';

export class CrearUsuarioAdminDto {

    @IsNotEmpty({ message: 'El nombre es obligatorio' })
    @IsString()
    nombre!: string;

    @IsNotEmpty({ message: 'El apellido es obligatorio' })
    @IsString()
    apellido!: string;

    @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
    @IsEmail({}, { message: 'El formato del correo es inválido' })
    correo!: string;

    @IsNotEmpty({ message: 'El nombre de usuario es obligatorio' })
    @IsString()
    nombreUsuario!: string;

    @IsNotEmpty({ message: 'La contraseña es obligatoria' })
    @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
    contrasena!: string;

    @IsNotEmpty({ message: 'La fecha de nacimiento es obligatoria' })
    fechaNacimiento!: string;

    @IsOptional()
    @IsString()
    descripcion?: string;

    @IsOptional()
    @IsString()
    fotoPerfil?: string;

    // Selector de rol requerido por el Sprint 4
    @IsNotEmpty({ message: 'El perfil es obligatorio' })
    @IsIn(['usuario', 'administrador'], { message: 'El perfil debe ser usuario o administrador' })
    perfil!: 'usuario' | 'administrador';
    
}