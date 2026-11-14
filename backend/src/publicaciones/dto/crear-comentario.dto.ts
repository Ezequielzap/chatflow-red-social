import { IsNotEmpty, IsString, IsMongoId, MaxLength } from 'class-validator';

// Contrato de datos para crear un nuevo comentario en una publicación
export class CrearComentarioDto {

    // Valida que el ID del usuario tenga los 24 caracteres hexadecimales de MongoDB
    @IsNotEmpty({ message: 'El ID del usuario es obligatorio' })
    @IsMongoId({ message: 'El ID del usuario debe ser un ObjectId válido de MongoDB' })
    usuarioId!: string;

    // Valida que el mensaje no esté vacío y no supere un límite razonable
    @IsNotEmpty({ message: 'El mensaje del comentario no puede estar vacío' })
    @IsString({ message: 'El mensaje debe ser un texto' })
    @MaxLength(500, { message: 'El comentario no puede superar los 500 caracteres' })
    mensaje!: string;
}