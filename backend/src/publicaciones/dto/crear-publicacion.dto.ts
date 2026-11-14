import { IsNotEmpty, IsString, IsOptional, MaxLength, IsMongoId } from 'class-validator';

//Para que el backend valide los datos que envía el 
//frontend antes de crear el posteo, necesitamos un DTO.

export class CrearPublicacionDto {

    @IsNotEmpty({ message: 'El título es obligatorio' })
    @IsString({ message: 'El título debe ser un texto' })
    @MaxLength(120, { message: 'El título no puede superar los 120 caracteres' })
    titulo!: string;

    @IsNotEmpty({ message: 'La descripción es obligatoria' })
    @IsString({ message: 'La descripción debe ser un texto' })
    descripcion!: string;

    @IsOptional()
    @IsString({ message: 'La imagen debe ser una cadena de texto' })
    imagen?: string;

    //valida que el ID del autor tenga el formato exacto de 24 caracteres hexadecimales de MongoDB Atlas, evitando que alguien mande IDs corruptos
    @IsNotEmpty({ message: 'El ID del autor es obligatorio' })
    @IsMongoId({ message: 'El ID del autor debe ser un ObjectId válido de MongoDB' })
    autor!: string;
}