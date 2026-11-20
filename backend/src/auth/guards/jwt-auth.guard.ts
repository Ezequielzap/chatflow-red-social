import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

//ADUANA de Seguridad
//El Guard implementa la interfaz CanActivate de NestJS. 
// Actúa como un filtro previo que se ejecuta antes de que la petición entre al controlador:

@Injectable()
export class JwtAuthGuard implements CanActivate {
    
    constructor(private readonly jwtService: JwtService) { }
    
    //Es el método que decide si la petición pasa (return true) o se rechaza
    canActivate(context: ExecutionContext): boolean {
        
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization;

        //es enviar el token en las cabeceras HTTP bajo el formato:
        // 1. Verificamos que venga la cabecera Authorization
        //verifica que esa cabecera exista. Si no viene nada, corta la ejecución con error 401 Unauthorized
        if (!authHeader) {
            throw new UnauthorizedException('Token de autenticación no provisto');
        }

        // 2. Extraemos el formato "Bearer <token>"
        const partes = authHeader.split(' ');

        //Valida el prefijo Bearer
        //para separar la palabra Bearer del string del token. Si el formato no coincide, rechaza la petición.
        if (partes.length !== 2 || partes[0] !== 'Bearer') {
            throw new UnauthorizedException('Formato de token inválido. Debe ser Bearer <token>');
        }

        const token = partes[1];

        try {
            // 3. Verificamos matemáticamente la firma y expiración del JWT
            //Verifica con la clave JWT_SECRET
            const payload = this.jwtService.verify(token);

            // 4. Al validar que el token es legítimo, 
            // cuelga los datos del usuario decodificado (sub que es el ID, correo, nombreUsuario, perfil) adentro de la petición (request).
            //A partir de ahí, cualquier controlador puede saber quién es el usuario autenticado con certeza absoluta, sin tener que preguntárselo al cliente en el body.
            request.user = payload;
            return true;

        } catch {
            throw new UnauthorizedException('Token inválido o expirado');
        }

    }
}