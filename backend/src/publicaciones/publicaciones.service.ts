import { Injectable, NotFoundException, ForbiddenException, BadRequestException, } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Publicacion, PublicacionDocument, } from './schemas/publicacion.schema.js';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { Usuario, UsuarioDocument } from '../usuarios/schemas/usuario.schema.js';

@Injectable()

export class PublicacionesService {
    constructor(
        //Le pide a NestJS que le inyecte el modelo de Mongoose que registramos en publicaciones.module.ts
        //Es como darle a este servicio las llaves para abrir, leer y escribir en la colección publicaciones de MongoDB Atlas.
        @InjectModel(Publicacion.name)
        private readonly publicacionModel: Model<PublicacionDocument>,
        @InjectModel(Usuario.name)
        private readonly usuarioModel: Model<UsuarioDocument>,
        //Inyectamos el servicio de Cloudinary para subir y eliminar fotos en la nube
        private readonly cloudinaryService: CloudinaryService,
    ) { }

    // 1. CREAR PUBLICACIÓN (con soporte para Multer, Cloudinary y Rollback)
    async crear(dto: CrearPublicacionDto, archivo?: Express.Multer.File): Promise<PublicacionDocument> {

        let imagenUrl = dto.imagen || '';
        let publicId = '';

        // Si el cliente subió un archivo físico mediante Multer, lo subimos a Cloudinary
        if (archivo && archivo.buffer) {
            const subida = await this.cloudinaryService.subir(archivo.buffer);
            imagenUrl = subida.url;
            publicId = subida.publicId;
        }

        //Instancia un nuevo documento con los datos validados del DTO.
        const nuevaPublicacion = new this.publicacionModel({
            titulo: dto.titulo,
            descripcion: dto.descripcion,
            imagen: imagenUrl,
            imagen_public_id: publicId,
            //Convierte el texto del ID que viene del frontend en un objeto de tipo ObjectId real de MongoDB.
            autor: new mongoose.Types.ObjectId(dto.autor),
            likes: [],
            activa: true,
        });

        try {
            //Guarda físicamente el documento en MongoDB Atlas.
            const guardada = await nuevaPublicacion.save();
            
            // Traemos los datos visibles del autor (nombre, usuario y foto)
            //Mongoose va a la colección de usuarios y adjunta el nombre, apellido, usuario y foto del autor. Así el frontend puede mostrar la tarjeta completa al instante sin hacer una segunda llamada a la API.
            return await guardada.populate('autor', 'nombre apellido nombreUsuario fotoPerfil');
        } catch (error) {
            // PATRÓN ROLLBACK (como vimos en clase):
            // Si MongoDB falla al guardar el documento, destruimos la foto
            // que acabamos de subir a Cloudinary para no dejar archivos huérfanos.
            if (publicId) {
                await this.cloudinaryService.eliminar(publicId);
            }
            throw error;
        }
    }


    // 2. LISTAR PUBLICACIONES (Paginación, filtros y ordenamiento)
    async obtenerTodas(
        //cuántos posteos traer por página (por defecto 10).
        limit: number = 10,
        //cuántos posteos saltearse
        offset: number = 0,
        //puede ser 'fecha' (más recientes primero) o 'likes' (más populares primero).
        orden: 'fecha' | 'likes' = 'fecha',
        //es opcional. Si se envía, filtra los posteos para que pertenezcan solo a ese usuario
        //Esto es exactamente lo que usaremos en la pantalla "Mi Perfil" para traer las últimas 3 publicaciones del usuario logueado.
        autorId?: string,
    ) {
        
        
        //PARTE1:El Armado del Filtro y la Paginación Segura

        //Toda consulta siempre arranca con { activa: true }. 
        // Esto garantiza que las publicaciones que fueron "dadas de baja" nunca aparezcan en el muro.
        const filtro: any = { activa: true };

        //si la peticion viene del perfil del usuario 
        //nos da el id y mustra los 3 ultimo posteos de ese usuario
        if (autorId) {
            if (!mongoose.Types.ObjectId.isValid(autorId)) {
                throw new BadRequestException('ID de autor inválido');
            }
            filtro.autor = new mongoose.Types.ObjectId(autorId);
        }

        //si el frontend no manda nada o manda 0 o -5, se fuerza a que como mínimo traiga 1 y por defecto 10.
        const lim = Math.max(1, Number(limit) || 10);
        //si mandan un número negativo, Math.max(0, ...) asegura que como mínimo sea 0 (el comienzo de la lista).
        const off = Math.max(0, Number(offset) || 0);

        //PARTE 2: Camino A (Si el usuario quiere ordenar por "Me gusta")
        
        // Si ordenan por likes, usamos agregación de MongoDB para calcular el tamaño del arreglo
        if (orden === 'likes') {
            const pipeline: any[] = [
                //filtra solo las publicaciones activas.
                { $match: filtro },
                //Agrega una columna temporal con el número de likes
                { $addFields: { cantidadLikes: { $size: '$likes' } } },
                //Ordena de mayor a menor (-1) por cantidadLikes
                { $sort: { cantidadLikes: -1, createdAt: -1 } },
                //Aplica la paginación.Saltea los que pide el offset y limita la cantidad
                { $skip: off },
                { $limit: lim },
                
                //// Paso 5: Cruza los datos con la colección de usuarios (como un JOIN)
                {
                    $lookup: {
                        from: 'usuarios',
                        localField: 'autor',
                        foreignField: '_id',
                        as: 'autor',
                        pipeline: [
                            {
                                $project: {
                                    nombre: 1,
                                    apellido: 1,
                                    nombreUsuario: 1,
                                    fotoPerfil: 1,
                                },
                            },
                        ],
                    },
                },
                //$unwind la aplana para que quede como un objeto directo { usuario }, 
                // exactamente igual que un .populate().
                { $unwind: '$autor' },
            ];

            const [publicaciones, total] = await Promise.all([
                this.publicacionModel.aggregate(pipeline).exec(),
                this.publicacionModel.countDocuments(filtro),
            ]);

            return { publicaciones, total, limit: lim, offset: off };
        }

        // Orden por defecto: fecha más reciente primero
        //promice.all
        //Trae los 10 posteos de la página actual
        //Cuenta cuántos posteos existen en total en toda la base de datos (countDocuments).
        const [publicaciones, total] = await Promise.all([
            this.publicacionModel
                .find(filtro)
                .populate('autor', 'nombre apellido nombreUsuario fotoPerfil')
                .populate('comentarios.usuario', 'nombre apellido nombreUsuario fotoPerfil')
                .sort({ createdAt: -1 })
                .skip(off)
                .limit(lim)
                .exec(),
            this.publicacionModel.countDocuments(filtro),
        ]);

        //Porque para armar los botones de paginación en Angular ("Página 1 de 4" o botón "Cargar más"),
        //  el frontend necesita saber cuántos posteos hay en total en el sistema.
        return { publicaciones, total, limit: lim, offset: off };
    }

    //------------------------------------------------------------------------

    // 3. DAR Y QUITAR LIKE (Toggle)
    //funciona como un interruptor de la luz

    // 3.1 DAR LIKE (POST /publicaciones/:id/like)
    async darLike(publicacionId: string, usuarioId: string) {
        if (!mongoose.Types.ObjectId.isValid(publicacionId)) {
            throw new BadRequestException('ID de publicación inválido');
        }
        if (!mongoose.Types.ObjectId.isValid(usuarioId)) {
            throw new BadRequestException('ID de usuario inválido');
        }

        const uId = new mongoose.Types.ObjectId(usuarioId);

        // Operación atómica: busca la publicación activa donde el usuario NO esté en el array
        const publicacion = await this.publicacionModel.findOneAndUpdate(
            {
                _id: publicacionId,
                activa: true,
                likes: { $ne: uId },
            },
            {
                $addToSet: { likes: uId },
            },
            { returnDocument: 'after' },
        );

        // Si no encontró el documento, es porque la publicación no existe, no está activa, o el usuario YA dio like
        if (!publicacion) {
            // Verificamos si no existe o si ya tenía like para dar un mensaje exacto
            const existe = await this.publicacionModel.findOne({ _id: publicacionId, activa: true });
            if (!existe) {
                throw new NotFoundException('Publicación no encontrada');
            }
            throw new BadRequestException('Ya le diste me gusta a esta publicación');
        }

        return {
            dioLike: true,
            totalLikes: publicacion.likes.length,
        };
    }

    // 3.2 QUITAR LIKE (DELETE /publicaciones/:id/like)
    async quitarLike(publicacionId: string, usuarioId: string) {
        if (!mongoose.Types.ObjectId.isValid(publicacionId)) {
            throw new BadRequestException('ID de publicación inválido');
        }
        if (!mongoose.Types.ObjectId.isValid(usuarioId)) {
            throw new BadRequestException('ID de usuario inválido');
        }

        const uId = new mongoose.Types.ObjectId(usuarioId);

        // Operación atómica: busca la publicación activa donde el usuario SÍ esté en el array
        const publicacion = await this.publicacionModel.findOneAndUpdate(
            {
                _id: publicacionId,
                activa: true,
                likes: uId,
            },
            {
                $pull: { likes: uId },
            },
            { returnDocument: 'after' },
        );

        // Si no encontró el documento, es porque la publicación no existe o el usuario NO dio like
        if (!publicacion) {
            const existe = await this.publicacionModel.findOne({ _id: publicacionId, activa: true });
            if (!existe) {
                throw new NotFoundException('Publicación no encontrada');
            }
            throw new BadRequestException('No le habías dado me gusta a esta publicación');
        }

        return {
            dioLike: false,
            totalLikes: publicacion.likes.length,
        };
    }

    //-------------------------------------------------------------------------------------

    // 4. BAJA LÓGICA (Solo por autor o administrador)
    async eliminar(publicacionId: string, usuarioId: string) {

        //Verifica que publicacionId cumpla con el formato de 24 caracteres
        if (!mongoose.Types.ObjectId.isValid(publicacionId)) {
            throw new BadRequestException('ID de publicación inválido');
        }
        if (!mongoose.Types.ObjectId.isValid(usuarioId)) {
            throw new BadRequestException('ID de usuario inválido');
        }

        //busca la publicacion si no existe (este inactiva o ya fue eliminada) devulve un error
        const publicacion = await this.publicacionModel.findById(publicacionId);
        if (!publicacion || !publicacion.activa) {
            throw new NotFoundException('Publicación no encontrada');
        }

        //CONTROL DE ACCESO Y PERMISOS VERIFICADOS EN EL SERVIDOR
        //Buscamos al usuario en la base de datos para no confiar en datos manipulables del cliente
        const usuario = await this.usuarioModel.findById(usuarioId);
        if (!usuario) {
            throw new NotFoundException('Usuario no encontrado');
        }

        //Compara el ID del autor de la publicación contra el ID del usuario que intenta borrarla.
        const esAutor = publicacion.autor.toString() === usuarioId;
        const esAdmin = usuario.perfil === 'administrador';
        
        //Si no coinciden y el usuario no tiene rol de administrador en el servidor
        //corta la ejecucucion y lanza error
        if (!esAutor && !esAdmin) {
            throw new ForbiddenException(
                'No tenés permisos para eliminar esta publicación (solo el autor o admin)',
            );
        }

        // Si la publicación tenía una foto alojada en Cloudinary, la eliminamos físicamente de la nube para liberar almacenamiento
        if (publicacion.imagen_public_id) {
            await this.cloudinaryService.eliminar(publicacion.imagen_public_id);
            publicacion.imagen_public_id = '';
        }

        // Baja lógica: marcamos como inactiva sin destruir el documento
        //El registro sigue existiendo en MongoDB para auditoría y estadísticas del Sprint 4,
        //pero desaparece del muro de los usuarios.
        publicacion.activa = false;
        await publicacion.save();

        return { mensaje: 'Publicación eliminada correctamente' };
    }
}
