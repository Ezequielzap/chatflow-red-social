import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

//definiendo el contrato de datos que MongoDB va a respetar para la colección de usuarios

@Schema({ timestamps: true })
export class Usuario {
    
    @Prop({ required: true, trim: true })
    nombre!: string;
    
    @Prop({ required: true, trim: true })
    apellido!: string;
    
    @Prop({ required: true, unique: true, lowercase: true, trim: true })
    correo!: string;
    
    @Prop({ required: true, unique: true, trim: true })
    nombreUsuario!: string;

    @Prop({ required: true })
    contrasena!: string;
    
    @Prop({ required: true })
    fechaNacimiento!: string;
    
    @Prop({ default: '' })
    descripcion?: string;
    
    @Prop({ default: 'https://cdn-icons-png.flaticon.com/512/847/847969.png' })
    fotoPerfil?: string;
    
    @Prop({ enum: ['usuario', 'administrador'], default: 'usuario' })
    perfil!: 'usuario' | 'administrador';

    // Campo de baja/alta lógica para el Sprint 4 (por defecto nace activo)
    @Prop({ default: true })
    activo!: boolean;

}
export type UsuarioDocument = HydratedDocument<Usuario>;
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);



