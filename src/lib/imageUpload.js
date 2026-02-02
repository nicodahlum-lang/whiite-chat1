"use client";

/**
 * Image upload utility for Whiite Chat
 * Uses Supabase Storage for secure image hosting
 */

// Maximum file size: 5MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Allowed image types
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

/**
 * Compress image before upload
 */
export async function compressImage(file, maxWidth = 1200, quality = 0.8) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas");
            let { width, height } = img;

            // Scale down if needed
            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, width, height);

            canvas.toBlob(
                (blob) => {
                    resolve(new File([blob], file.name, { type: "image/jpeg" }));
                },
                "image/jpeg",
                quality
            );
        };
        img.src = URL.createObjectURL(file);
    });
}

/**
 * Validate image file
 */
export function validateImage(file) {
    if (!file) {
        return { valid: false, error: "No file selected" };
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
        return { valid: false, error: "Invalid file type. Allowed: JPG, PNG, GIF, WebP" };
    }

    if (file.size > MAX_FILE_SIZE) {
        return { valid: false, error: "File too large. Maximum size: 5MB" };
    }

    return { valid: true };
}

/**
 * Upload image to Supabase Storage
 */
export async function uploadImage(supabase, file, userId) {
    // Validate
    const validation = validateImage(file);
    if (!validation.valid) {
        return { error: validation.error };
    }

    try {
        // Compress image
        const compressedFile = await compressImage(file);

        // Generate unique filename
        const timestamp = Date.now();
        const extension = "jpg";
        const filename = `${userId}/${timestamp}.${extension}`;

        // Upload to Supabase Storage
        const { data, error } = await supabase.storage
            .from("chat-images")
            .upload(filename, compressedFile, {
                cacheControl: "3600",
                upsert: false,
            });

        if (error) {
            console.error("Upload error:", error);
            return { error: error.message };
        }

        // Get public URL
        const { data: urlData } = supabase.storage
            .from("chat-images")
            .getPublicUrl(data.path);

        return { url: urlData.publicUrl, path: data.path };
    } catch (err) {
        console.error("Upload failed:", err);
        return { error: "Upload failed. Please try again." };
    }
}

/**
 * Delete image from storage
 */
export async function deleteImage(supabase, path) {
    const { error } = await supabase.storage
        .from("chat-images")
        .remove([path]);

    return { error: error?.message };
}

/**
 * Create image preview
 */
export function createPreview(file) {
    return URL.createObjectURL(file);
}

/**
 * Revoke image preview to free memory
 */
export function revokePreview(url) {
    URL.revokeObjectURL(url);
}
