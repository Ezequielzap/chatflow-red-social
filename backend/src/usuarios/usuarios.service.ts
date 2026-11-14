import { Injectable,NotFoundException  } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Usuario, UsuarioDocument } from './schemas/usuario.schema.js';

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

}
