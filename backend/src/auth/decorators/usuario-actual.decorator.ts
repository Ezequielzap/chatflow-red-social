import { createParamDecorator, ExecutionContext } from '@nestjs/common';

//UNA VEZ VALIDADO EL TOKEN:
//para leerlo en NestJS  creamos un decorador de parámetro personalizado (@UsuarioActual())

//una función nativa de NestJS para fabricar decoradores propios
export const UsuarioActual = createParamDecorator(

    (data: string | undefined, ctx: ExecutionContext) => {

        //Accede al contexto de la petición
        const request = ctx.switchToHttp().getRequest();

        //Extrae automáticamente la propiedad
        const user = request.user;

        // Si le pasamos un parámetro como @UsuarioActual('sub'), 
        // nos devuelve directamente el ID (string). 
        // Si lo usamos sin parámetros como @UsuarioActual(), nos devuelve todo el objeto del usuario.
        return data ? user?.[data] : user;

    },
);