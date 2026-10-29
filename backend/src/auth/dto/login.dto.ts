import { IsString, IsNotEmpty } from "class-validator";

//contrato de entrada para la peticion de logn
export class LoginDto {
    //el identificador peude ser el correo o el nombre de usuario

    @IsString()
    @IsNotEmpty({ message: 'El correo o nombre de usuario es obligatorio' })
    identificador!: string;
    
    @IsString()
    @IsNotEmpty({ message: 'La contraseña es obligatoria' })
    contrasena!: string;
}