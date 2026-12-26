import { supabase } from '../supabaseClient';

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Uploads an image blob to Supabase Storage and returns the public URL.
 * Validates MIME type and max file size before uploading.
 */
export const uploadResultImage = async (imageBlob, fileName) => {
    try {
        if (!imageBlob || typeof imageBlob.size !== 'number') {
            throw new Error('Archivo de imagen no válido.');
        }
        if (imageBlob.size > MAX_IMAGE_BYTES) {
            throw new Error('La imagen supera el peso máximo permitido de 5 MB.');
        }
        const mime = imageBlob.type || 'image/png';
        if (!ALLOWED_IMAGE_MIMES.has(mime)) {
            throw new Error('Tipo de archivo no permitido. Solo se aceptan imágenes PNG, JPG o WebP.');
        }

        const safeName = String(fileName || `result-${Date.now()}.png`)
            .replace(/[^a-zA-Z0-9._/-]/g, '_')
            .replace(/\.\.+/g, '_');

        const { error } = await supabase.storage
            .from('test-results')
            .upload(safeName, imageBlob, {
                cacheControl: '3600',
                upsert: true,
                contentType: mime
            });

        if (error) {
            console.error('Error uploading image to Supabase:', error);
            throw new Error('No se pudo subir la imagen de resultados.');
        }

        const { data: publicUrlData } = supabase.storage
            .from('test-results')
            .getPublicUrl(safeName);

        if (!publicUrlData || !publicUrlData.publicUrl) {
            throw new Error('No se pudo obtener la URL pública de la imagen.');
        }

        return publicUrlData.publicUrl;
    } catch (err) {
        console.error('Unexpected error during image upload:', err);
        throw err;
    }
};
