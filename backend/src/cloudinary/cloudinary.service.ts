import { Injectable, Logger, ServiceUnavailableException, BadGatewayException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'crypto';

export const MAX_IMAGEN_BYTES = 5 * 1024 * 1024; // Límite de 5 MB

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);

  // Lee y valida las credenciales del .env
  private opciones() {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new ServiceUnavailableException('Falta configurar las variables de Cloudinary en el archivo .env');
    }
    return {
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    };
  }

  // Sube el buffer a Cloudinary usando upload_stream
  async subir(buffer: Buffer,carpeta: string = 'chatflow/publicaciones',): Promise<{ url: string; publicId: string }> {
    
    const opciones = this.opciones();

    return new Promise((resolve, reject) => {
      
      //canal de datos q convierte el buffer ->  flujo continuo de partes q se envian a cloudinary
      //es una tuberia para subirlo de forma segura a la nube

      const stream = cloudinary.uploader.upload_stream(
        
        //configuramos los parametros del destino 
        {
          ...opciones,
          folder: carpeta,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
          public_id: randomUUID(),
          overwrite: false,
        },
        (error, resultado) => {
          if (error || !resultado) {
            this.logger.error('Error al subir a Cloudinary', error);
            return reject(new BadGatewayException('No se pudo subir la imagen al servidor en la nube'));
          }
          //enviamos a la URL 
          resolve({
            url: resultado.secure_url,
            publicId: resultado.public_id,
          });
        },
      );

      // Enviamos el buffer al stream cierra la tuberia | envio completado a cloudinary
      stream.end(buffer);
    });
  }

  // Sube una imagen en formato Base64 (Data URI) a Cloudinary para fotos de perfil
  //SE USA CUANDO NOS REGISTRAMOS PARA PREVISUALIZAR LA FOTO DE PERFIL
  async subirBase64(

    dataUri: string,
    carpeta: string = 'chatflow/avatares',
  ): Promise<{ url: string; publicId: string }> {
    const opciones = this.opciones();

    try {
      const resultado = await cloudinary.uploader.upload(dataUri, {
        ...opciones,
        folder: carpeta,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        public_id: randomUUID(),
        overwrite: false,
      });

      return {
        url: resultado.secure_url,
        publicId: resultado.public_id,
      };
    } catch (error) {
      this.logger.error('Error al subir avatar en Base64 a Cloudinary', error);
      throw new BadGatewayException('No se pudo subir la foto de perfil al servidor en la nube');
    }
  }

  // Elimina la imagen en Cloudinary
  async eliminar(publicId?: string): Promise<void> {
    if (!publicId) return;
    try {
      await cloudinary.uploader.destroy(publicId, {
        ...this.opciones(),
        resource_type: 'image',
        invalidate: true,
      });
      this.logger.log(`Imagen eliminada de Cloudinary: ${publicId}`);
    } catch (error) {
      this.logger.warn(`Pendiente de limpieza en Cloudinary: ${publicId}`);
    }
  }
}