import { IsNotEmpty, IsString, IsMongoId, MaxLength } from 'class-validator';

// Valida que solo el creador pueda editar el comentario por su ID de usuario
export class EditarComentarioDto {

    // Identificador del usuario que intenta editar para validar autoría en el backend
    @IsNotEmpty({ message: 'El ID del usuario es obligatorio' })
    @IsMongoId({ message: 'El ID del usuario debe ser un ObjectId válido de MongoDB' })
    usuarioId!: string;

    // Nuevo texto para el comentario
    @IsNotEmpty({ message: 'El nuevo mensaje no puede estar vacío' })
    @IsString({ message: 'El mensaje debe ser un texto' })
    @MaxLength(500, { message: 'El comentario no puede superar los 500 caracteres' })
    mensaje!: string;
}