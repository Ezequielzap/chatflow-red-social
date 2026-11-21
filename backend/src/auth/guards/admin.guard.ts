import { CanActivate, ExecutionContext, Injectable, ForbiddenException, } from '@nestjs/common';

//SE EJECUTA DESPUES DE VALIDAR EL TOKEN 
//verifica q el usuario tega el perfil === administrador
//sino corta y tira error

@Injectable()
export class AdminGuard implements CanActivate {

    canActivate(context: ExecutionContext): boolean {
    
        const request = context.switchToHttp().getRequest();
        const user = request.user;

        // Verificamos si existe usuario autenticado y si su rol es administrador
        if (!user || user.perfil !== 'administrador') {
            throw new ForbiddenException(
                'Acceso denegado: se requieren permisos de administrador para realizar esta acción',
            );
        }

        return true;
    }
}