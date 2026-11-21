import { Injectable, BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {

    constructor(
        private readonly usuariosService: UsuariosService,
        private readonly cloudinaryService: CloudinaryService,

        private readonly jwtService: JwtService,
    ) { }

    //flujo del registro
    async registro(dto: RegistroDto) {
        //1-validar que las 2 contraseñas sean iguales
        if (dto.contrasena !== dto.repetirContrasena) {
            throw new BadRequestException('Las contraseñas no coinciden');
        }

        //2-verificar que el correo no este duplicado
        const existeCorreo = await this.usuariosService.findByEmail(dto.correo);
        if (existeCorreo) {
            throw new ConflictException('El correo electronico ya esta registrado')
        }

        //3-verificar que el nombre de usuario no este tomado
        const existeUsuario = await this.usuariosService.findByUsername(dto.nombreUsuario);
        if (existeUsuario) {
            throw new ConflictException('El nombre de usuario ya está en uso');
        }

        //4-Encriptar la contraseña
        const salt = await bcrypt.genSalt(10);
        const contrasenaHasheada = await bcrypt.hash(dto.contrasena, salt);

        //5-Si el usuario subió una foto en Base64, la subimos a Cloudinary para guardar solo la URL limpia en MongoDB
        let fotoUrl = dto.fotoPerfil;
        if (fotoUrl && fotoUrl.startsWith('data:image')) {
            const subida = await this.cloudinaryService.subirBase64(fotoUrl, 'chatflow/avatares');
            fotoUrl = subida.url;
        }

        //6-preparar datos y guardar en mongoDB
        //evita q la contraseña duplicada se guarde en la BD

        const { repetirContrasena, ...datosParaGuardar } = dto;

        const nuevoUsuario = await this.usuariosService.create({
            ...datosParaGuardar,
            fotoPerfil: fotoUrl,
            contrasena: contrasenaHasheada
        })

        //7-devolver los datos del usuario sin la contraseña y con el token firmado
        const usuarioObj = nuevoUsuario.toObject();
        delete (usuarioObj as any).contrasena;

        //Es la carga útil de datos que viaja dentro del token
        const payload = {
            //para guardar el identificador único del usuario (_id).
            //También incluimos correo, nombreUsuario y perfil para tener esa información disponible en el token.
            sub: nuevoUsuario._id.toString(),
            correo: nuevoUsuario.correo,
            nombreUsuario: nuevoUsuario.nombreUsuario,
            perfil: nuevoUsuario.perfil,
        };
        //Toma los datos del payload.
        //calculada según los 15 minutos que configuramos en auth.module.ts.
        //Firma todo criptográficamente usando el JWT_SECRET del archivo .env.
        const token = this.jwtService.sign(payload);

        return {
            usuario: usuarioObj,
            token,
        }
    }

    //flujo del login
    async login(dto: LoginDto) {

        //1-buscar al usuario por correo o nombre de usuario
        const usuario = await this.usuariosService.findByIdentifier(dto.identificador);
        if (!usuario) {
            throw new UnauthorizedException('Credenciales invalidas');
        }

        //2-Comparar la contraseña ingresada con el hash guardado en mongoDB
        const contrasenaValida = await bcrypt.compare(dto.contrasena, usuario.contrasena);
        if (!contrasenaValida) {
            throw new UnauthorizedException('Credenciales invalidas');
        }

        // VALIDACIÓN SPRINT 4: Bloqueo si la cuenta fue deshabilitada por un administrador
        // Se evalúa explícitamente usuario.activo === false para compatibilidad con usuarios existentes
        // Bloqueo si la cuenta fue deshabilitada por un administrador
        if (usuario.activo === false) {
            throw new UnauthorizedException('Tu cuenta ha sido deshabilitada por un administrador');
        }
        
        //3-devolver los datos del usuario sin la contraseña y con el token firmado
        const usuarioObj = usuario.toObject();
        delete (usuarioObj as any).contrasena;

        const payload = {
            //para guardar el identificador único del usuario (_id).
            //También incluimos correo, nombreUsuario y perfil para tener esa información disponible en el token.
            sub: usuario._id.toString(),
            correo: usuario.correo,
            nombreUsuario: usuario.nombreUsuario,
            perfil: usuario.perfil,
        };
        const token = this.jwtService.sign(payload);

        //Toma los datos del payload.
        //calculada según los 15 minutos que configuramos en auth.module.ts.
        //Firma todo criptográficamente usando el JWT_SECRET del archivo .env.
        return {
            usuario: usuarioObj,
            token,
        };
    }

    // Verificar si el token sigue vigente y devolver los datos actualizados del usuario
    async autorizar(token: string) {
        try {
            //Verifica matemáticamente dos cosas
            const payload = this.jwtService.verify(token);
            //Que la firma del token coincida con nuestra clave secreta (asegura que nadie manipuló los datos).
            //Que la hora actual sea menor a la hora de expiración (que no hayan pasado más de 15 minutos

            const usuario = await this.usuariosService.findOne(payload.sub);

            // VALIDACIÓN SPRINT 4: Bloqueo inmediato si la cuenta fue deshabilitada por un admin
            if (usuario.activo === false) {
                throw new UnauthorizedException('Tu cuenta ha sido deshabilitada por un administrador');
            }

            const usuarioObj = usuario.toObject();

            delete (usuarioObj as any).contrasena;
            //Si es válido, extrae el payload.sub, 
            //busca al usuario en Mongo para confirmar que la cuenta existe en la base de datos, le quita la contraseña y devuelve sus datos actualizados.
            return { usuario: usuarioObj };

            //Si el token expiró o la firma no coincide, verify() lanza un error automáticamente y salta al bloque catch
        } catch (error) {
            if (error instanceof UnauthorizedException) {
                throw error;
            }
            throw new UnauthorizedException('Token inválido o expirado');
        }
    }

    // Renovar el token por otros 15 minutos si el actual sigue siendo válido
    async refrescar(token: string) {
        try {
            //Verifica que el token actual todavía sea legítimo (verify)
            const payload = this.jwtService.verify(token);

            // Validar que la cuenta siga activa antes de extenderle la sesión
            const usuario = await this.usuariosService.findOne(payload.sub);
            if (usuario.activo === false) {
                throw new UnauthorizedException('Tu cuenta ha sido deshabilitada por un administrador');
            }

            //i ya expiró totalmente, no permite renovarlo y exige iniciar sesión de nuevo.
            const nuevoPayload = {
                sub: payload.sub,
                correo: payload.correo,
                nombreUsuario: payload.nombreUsuario,
                perfil: payload.perfil,
            };

            //Si aún es válido, toma los datos del usuario y genera un nuevo token con sign()
            const nuevoToken = this.jwtService.sign(nuevoPayload);

            //Al generarse un token nuevo en ese instante, el reloj de 15 minutos vuelve a empezar de cero, permitiendo que el usuario continúe conectado sin interrupciones.
            return { token: nuevoToken };

        } catch (error) {
            if (error instanceof UnauthorizedException) {
                throw error;
            }
            throw new UnauthorizedException('No se pudo refrescar el token');
        }
    }


}
