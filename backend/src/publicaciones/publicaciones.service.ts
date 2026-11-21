import { Injectable, NotFoundException, ForbiddenException, BadRequestException, } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Publicacion, PublicacionDocument, } from './schemas/publicacion.schema.js';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { Usuario, UsuarioDocument } from '../usuarios/schemas/usuario.schema.js';
import { CrearComentarioDto } from './dto/crear-comentario.dto.js';
import { EditarComentarioDto } from './dto/editar-comentario.dto.js';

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

    // -------------------------------------------------------------------------------------
    // 5. OBTENER UNA PUBLICACIÓN POR ID (Para verla grande en /publicaciones/:id)
    async obtenerPorId(id: string) {
        //comprueba que el ID tenga los 24 caracteres | echaza con 400 Bad Request antes de que la base de datos tire un error interno.
        if (!mongoose.Types.ObjectId.isValid(id)) {
            throw new BadRequestException('ID de publicación inválido');
        }

        const publicacion = await this.publicacionModel
            .findOne({ _id: id, activa: true })
            //Reemplaza el ID de cada autor de comentario por sus datos
            //para que al lado de cada mensaje se vea la foto y el @usuario de quien comentó.

            .populate('autor', 'nombre apellido nombreUsuario fotoPerfil')
            .populate('comentarios.usuario', 'nombre apellido nombreUsuario fotoPerfil')
            .exec();
        // Si no existe, lanza NotFoundException (código HTTP 404).
        if (!publicacion) {
            throw new NotFoundException('Publicación no encontrada');
        }

        return publicacion;
    }

    // -------------------------------------------------------------------------------------
    // 6. AGREGAR COMENTARIO (POST /publicaciones/:id/comentarios)
    // Guarda el comentario con usuario, fecha y modificado: false
    async agregarComentario(publicacionId: string, dto: CrearComentarioDto) {

        //Verifica que la publicación exista y esté activa, 
        //y que el usuario que intenta comentar exista en la base de datos de usuarios.
        if (!mongoose.Types.ObjectId.isValid(publicacionId)) {
            throw new BadRequestException('ID de publicación inválido');
        }

        const publicacion = await this.publicacionModel.findOne({ _id: publicacionId, activa: true });
        if (!publicacion) {
            throw new NotFoundException('Publicación no encontrada');
        }

        const usuario = await this.usuarioModel.findById(dto.usuarioId);
        if (!usuario) {
            throw new NotFoundException('Usuario no encontrado');
        }

        //Crea el objeto comentario
        const nuevoComentario = {
            _id: new mongoose.Types.ObjectId(),//Le genera un ID propio y único al comentario
            usuario: new mongoose.Types.ObjectId(dto.usuarioId),//El ID del autor del comentario.
            mensaje: dto.mensaje.trim(),//el texto ingresado
            modificado: false,//Nace como un comentario nuevo y original.
            fecha: new Date(),//La marca de tiempo exacta del momento en que se envió.
        };

        //Guardado en array embebido 
        publicacion.comentarios.push(nuevoComentario as any);
        //MongoDB guarda el comentario adentro del documento del posteo.
        await publicacion.save();

        //Devuelve el comentario recién creado ya armado con los datos del usuario
        return {
            _id: nuevoComentario._id.toString(),
            usuario: {
                _id: usuario._id.toString(),
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                nombreUsuario: usuario.nombreUsuario,
                fotoPerfil: usuario.fotoPerfil,
            },
            mensaje: nuevoComentario.mensaje,
            modificado: false,
            fecha: nuevoComentario.fecha,
        };
    }

    // -------------------------------------------------------------------------------------
    // 7. OBTENER COMENTARIOS PAGINADOS (GET /publicaciones/:id/comentarios)
    // Ordena los más recientes primero y pagina con offset y limit para el botón "Cargar más"
    async obtenerComentarios(publicacionId: string, limit: number = 10, offset: number = 0) {
        if (!mongoose.Types.ObjectId.isValid(publicacionId)) {
            throw new BadRequestException('ID de publicación inválido');
        }

        //Trae la publicación
        const publicacion = await this.publicacionModel
            .findOne({ _id: publicacionId, activa: true })
            .populate('comentarios.usuario', 'nombre apellido nombreUsuario fotoPerfil')
            .exec();

        if (!publicacion) {
            throw new NotFoundException('Publicación no encontrada');
        }

        // Ordenamos los más recientes primero según su fecha
        //Esto garantiza que los comentarios más nuevos aparezcan arriba y los viejos abajo.
        const comentariosOrdenados = [...publicacion.comentarios].sort(
            (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
        );

        const lim = Math.max(1, Number(limit) || 10);
        const off = Math.max(0, Number(offset) || 0);

        const comentariosPaginados = comentariosOrdenados.slice(off, off + lim);

        //para que el front sepa si todavía quedan comentarios por cargar o si ya llegó al final.
        return {
            comentarios: comentariosPaginados,
            total: publicacion.comentarios.length,
            limit: lim,
            offset: off,
        };
    }

    // -------------------------------------------------------------------------------------
    // 8. EDITAR COMENTARIO (PUT /publicaciones/:id/comentarios/:comentarioId)
    // Solo el autor puede editar su comentario y se le agrega el atributo modificado: true
    async editarComentario(publicacionId: string, comentarioId: string, dto: EditarComentarioDto,) {
        if (!mongoose.Types.ObjectId.isValid(publicacionId)) {
            throw new BadRequestException('ID de publicación inválido');
        }
        if (!mongoose.Types.ObjectId.isValid(comentarioId)) {
            throw new BadRequestException('ID de comentario inválido');
        }

        const publicacion = await this.publicacionModel
            //Busca la publicación activa y adentro de su array de comentarios localiza el comentario exacto con
            .findOne({ _id: publicacionId, activa: true })
            .populate('comentarios.usuario', 'nombre apellido nombreUsuario fotoPerfil');

        if (!publicacion) {
            throw new NotFoundException('Publicación no encontrada');
        }

        //Compara el ID del autor del comentario con el dto.usuarioId
        const comentario = publicacion.comentarios.find(
            (c) => c._id?.toString() === comentarioId,
        );

        if (!comentario) {
            throw new NotFoundException('Comentario no encontrado');
        }

        // Verificamos que el usuario que intenta editar sea el autor del comentario
        const autorId = (comentario.usuario as any)._id
            ? (comentario.usuario as any)._id.toString()
            : comentario.usuario.toString();

        if (autorId !== dto.usuarioId) {
            throw new ForbiddenException('Solo el autor puede editar este comentario');
        }

        // Modificamos el mensaje y marcamos modificado
        //Actualiza el texto con el nuevo mensaje.
        comentario.mensaje = dto.mensaje.trim();
        //Setea comentario.modificado = true.
        comentario.modificado = true;

        //Guarda en base de datos con await publicacion.save() y 
        //devuelve el comentario actualizado para que Angular pinte al lado del texto la etiqueta (editado).
        await publicacion.save();

        return comentario;
    }

    // =====================================================================================
    // SPRINT 4: MÉTODOS DE ESTADÍSTICAS Y MÉTRICAS (Aggregation Pipelines con Fechas)
    // =====================================================================================

    // Helper privado para parsear fechas de inicio y fin
    private parsearRangoFechas(desde?: string, hasta?: string) {
        const fechaDesde = desde ? new Date(`${desde}T00:00:00.000Z`) : new Date(0);
        const fechaHasta = hasta ? new Date(`${hasta}T23:59:59.999Z`) : new Date();
        return { fechaDesde, fechaHasta };
    }

    // 1. Cantidad de publicaciones realizadas por cada usuario en un lapso de tiempo
    async estadisticasPublicacionesPorUsuario(desde?: string, hasta?: string) {
        const { fechaDesde, fechaHasta } = this.parsearRangoFechas(desde, hasta);

        const pipeline = [
            // Filtra publicaciones activas creadas dentro del rango de fechas
            {
                $match: {
                    activa: true,
                    createdAt: { $gte: fechaDesde, $lte: fechaHasta },
                },
            },
            // Agrupa por autor y cuenta el total
            {
                $group: {
                    _id: '$autor',
                    totalPublicaciones: { $sum: 1 },
                },
            },
            // Une con la colección usuarios para obtener el nombre y @usuario
            {
                $lookup: {
                    from: 'usuarios',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'autor',
                },
            },
            { $unwind: '$autor' },
            {
                $project: {
                    _id: 1,
                    usuarioId: '$_id',
                    nombreUsuario: '$autor.nombreUsuario',
                    nombreCompleto: { $concat: ['$autor.nombre', ' ', '$autor.apellido'] },
                    total: '$totalPublicaciones',
                },
            },
            // Ordena de mayor a menor cantidad
            { $sort: { total: -1 } },
        ];

        return this.publicacionModel.aggregate(pipeline as any).exec();
    }

    // 2. Cantidad de comentarios realizados a lo largo del tiempo (agrupados por fecha para gráfico de líneas)
    async estadisticasComentariosTotales(desde?: string, hasta?: string) {
        const { fechaDesde, fechaHasta } = this.parsearRangoFechas(desde, hasta);

        const pipeline = [
            { $match: { activa: true } },
            // Desanida el arreglo de comentarios embebidos
            { $unwind: '$comentarios' },
            // Filtra los comentarios por su fecha exacta
            {
                $match: {
                    'comentarios.fecha': { $gte: fechaDesde, $lte: fechaHasta },
                },
            },
            // Agrupa por día en formato YYYY-MM-DD
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$comentarios.fecha' },
                    },
                    total: { $sum: 1 },
                },
            },
            // Ordena cronológicamente
            { $sort: { _id: 1 } },
            {
                $project: {
                    _id: 0,
                    fecha: '$_id',
                    total: 1,
                },
            },
        ];

        return this.publicacionModel.aggregate(pipeline as any).exec();
    }

    // 3. Cantidad de comentarios en cada publicación en un lapso de tiempo (para gráfico de torta/dona)
    async estadisticasComentariosPorPublicacion(desde?: string, hasta?: string) {
        const { fechaDesde, fechaHasta } = this.parsearRangoFechas(desde, hasta);

        const pipeline = [
            { $match: { activa: true } },
            { $unwind: '$comentarios' },
            {
                $match: {
                    'comentarios.fecha': { $gte: fechaDesde, $lte: fechaHasta },
                },
            },
            // Agrupa por publicación y acumula los comentarios recibidos
            {
                $group: {
                    _id: '$_id',
                    titulo: { $first: '$titulo' },
                    total: { $sum: 1 },
                },
            },
            { $sort: { total: -1 } },
            { $limit: 8 }, // Tomamos las 8 más comentadas para que el gráfico sea legible
            {
                $project: {
                    _id: 1,
                    publicacionId: '$_id',
                    titulo: 1,
                    total: 1,
                },
            },
        ];

        return this.publicacionModel.aggregate(pipeline as any).exec();
    }

}
