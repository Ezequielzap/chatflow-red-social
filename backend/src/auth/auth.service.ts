import { Injectable, BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { RegistroDto } from './dto/registro.dto.js';
import { LoginDto } from './dto/login.dto.js';


@Injectable()
export class AuthService {

    constructor(
        private readonly usuariosService: UsuariosService,
        private readonly cloudinaryService: CloudinaryService,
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
        const { repetirContrasena, ...datosParaGuardar } = dto;
        const nuevoUsuario = await this.usuariosService.create({
            ...datosParaGuardar,
            fotoPerfil: fotoUrl,
            contrasena: contrasenaHasheada
        })

        //7-devolver los datos del usuario sin la contraseña
        const usuarioObj = nuevoUsuario.toObject();
        delete (usuarioObj as any).contrasena;
        return usuarioObj;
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

        //3-devolcer los datos del usuario sin la contraseña
        const usuarioObj = usuario.toObject();
        delete (usuarioObj as any).contrasena;
        return usuarioObj;
    }












}
