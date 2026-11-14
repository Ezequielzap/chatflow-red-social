import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { Usuario } from '../../usuarios/schemas/usuario.schema.js';

//definiendo el contrato de datos que MongoDB va a respetar para la colección de publicaciones

// Esquema de subdocumento para Comentarios
@Schema({ timestamps: true })
export class Comentario {
    _id?: mongoose.Types.ObjectId;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true })
    usuario!: Usuario | mongoose.Types.ObjectId;

    @Prop({ required: true, trim: true })
    mensaje!: string;

    @Prop({ default: false })
    modificado!: boolean;

    @Prop({ default: Date.now })
    fecha!: Date;
}
export const ComentarioSchema = SchemaFactory.createForClass(Comentario);

@Schema({ timestamps: true })

export class Publicacion {
    
    // 1. Título de la publicación (obligatorio)
    @Prop({ required: true, trim: true })
    titulo!: string;
    
    // 2. Descripción o contenido del post (obligatorio)
    @Prop({ required: true, trim: true })
    descripcion!: string;
    
        // 3. Imagen adjunta opcional
    @Prop({ default: '' })
    imagen?: string;
    // Identificador público en Cloudinary para poder borrar la imagen al eliminar el post
    @Prop({ default: '' })
    imagen_public_id?: string;
    
    // 4. Autor: referencia al ID del Usuario que la creó
    //Este ID apunta a un documento real de la colección de Usuarios
    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true })
    autor!: Usuario | mongoose.Types.ObjectId;
    
    // 5. Likes: arreglo con los IDs de usuarios que dieron "Me gusta"
    // (Guardamos los IDs para asegurar que cada usuario pueda dar como máximo 1 like)
    @Prop({ type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' }], default: [] })
    likes!: mongoose.Types.ObjectId[];

    // 6. Comentarios asociados a la publicación (Requisito Sprint 2 y Sprint 3)
    @Prop({ type: [ComentarioSchema], default: [] })
    comentarios!: Comentario[];

    // 7. Baja lógica: cuando se elimina, se cambia a false (no se borra físicamente)
    @Prop({ default: true })
    activa!: boolean;
}
export type PublicacionDocument = HydratedDocument<Publicacion>;
export const PublicacionSchema = SchemaFactory.createForClass(Publicacion);