import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { Usuario, UsuarioDocument } from './schemas/usuario.schema.js';
import { CrearUsuarioAdminDto } from './dto/crear-usuario-admin.dto.js';

@Injectable()
export class UsuariosService {
    constructor(
        @InjectModel(Usuario.name) private readonly model: Model<UsuarioDocument>) { }

    //Guardar Nuevo Usuario
    //Toma los datos del usuario y crea una nueva instancia del modelo en memoria.
    create(datos: Partial<Usuario>) {
        return new this.model(datos).save();
    }

    // Buscar un usuario por su ID de MongoDB
    async findOne(id: string) {
        const usuario = await this.model.findById(id).exec();
        if (!usuario) throw new NotFoundException('Usuario no encontrado');
        return usuario;
    }

    //Buscar por Correo
    //Busca en MongoDB un documento donde el campo correo coincida exactamente con el que le pasamos.
    findByEmail(correo: string) {
        return this.model.findOne({ correo }).exec()
    }

    //Buscar por nombre de Usuario
    //Busca en MongoDB si ya existe alguien con ese nombreUsuario
    findByUsername(nombreUsuario: string) {
        return this.model.findOne({ nombreUsuario }).exec()
    }

    //Buscar por correo o nombre de usuario para el login
    //Resuelve en una sola consulta a MongoDB la búsqueda para el Login.
    findByIdentifier(identificador: string) {
        //Traeme el usuario cuyo correo sea igual al identificador O cuyo nombreUsuario sea igual al identificador
        return this.model.findOne({ $or: [{ correo: identificador }, { nombreUsuario: identificador }] }).exec()
    }

    //METODOS PARA EL SPRINT 4

    // 1. Listar todos los usuarios para el panel (sin devolver contraseñas)
    async findAll() {
        return this.model
            .find()
            .select('-contrasena')
            .sort({ createdAt: -1 })
            .exec();
    }

    // 2. Crear usuario desde el panel asignándole rol
    async crearDesdeAdmin(dto: CrearUsuarioAdminDto) {

        // Valida que el correo no esté duplicado
        const existeCorreo = await this.findByEmail(dto.correo);

        if (existeCorreo) {
            throw new ConflictException('El correo electrónico ya está registrado');
        }

        // Valida que el nombre de usuario no esté tomado
        const existeUsuario = await this.findByUsername(dto.nombreUsuario);

        if (existeUsuario) {
            throw new ConflictException('El nombre de usuario ya está en uso');
        }

        // Hashea la contraseña con bcrypt
        const salt = await bcrypt.genSalt(10);
        const contrasenaHasheada = await bcrypt.hash(dto.contrasena, salt);
        const nuevoUsuario = new this.model({
            ...dto,
            contrasena: contrasenaHasheada,
            activo: true,
        });

        const guardado = await nuevoUsuario.save();
        const obj = guardado.toObject();
        delete (obj as any).contrasena;
        return obj;
    }

    // 3. Baja lógica: deshabilitar usuario
    async deshabilitar(id: string) {

        if (!mongoose.Types.ObjectId.isValid(id)) {
            throw new BadRequestException('ID de usuario inválido');
        }

        const usuario = await this.model
            .findByIdAndUpdate(id, { activo: false }, { returnDocument: 'after' })
            .select('-contrasena')
            .exec();

        if (!usuario) throw new NotFoundException('Usuario no encontrado');
        return usuario;
    }

    // 4. Alta lógica: rehabilitar usuario
    async habilitar(id: string) {

        if (!mongoose.Types.ObjectId.isValid(id)) {
            throw new BadRequestException('ID de usuario inválido');
        }

        const usuario = await this.model
            .findByIdAndUpdate(id, { activo: true }, { returnDocument: 'after' })
            .select('-contrasena')
            .exec();

        if (!usuario) throw new NotFoundException('Usuario no encontrado');
        return usuario;
    }


}
