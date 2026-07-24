export const convertToWebP = (file) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            canvas.toBlob((blob) => {
                if (!blob) return reject(new Error('Canvas is empty'));
                resolve(new File([blob], 'logo.webp', { type: 'image/webp' }));
            }, 'image/webp', 0.9);
        };
        img.onerror = reject;
        img.src = URL.createObjectURL(file);
    });
};

export const validateLogoImage = (file) => {
    if (!file) return { valid: false, error: "No file selected." };

    if (!file.type.startsWith('image/')) {
        return { valid: false, error: "Blocked: Please select an image file only." };
    }

    // 30MB limit
    if (file.size > 31457280) {
        return { valid: false, error: "Error: Image exceeds 30MB limit." };
    }

    return { valid: true };
};

export const convertSignatureToWebP = (file) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            canvas.toBlob((blob) => {
                if (!blob) return reject(new Error('Canvas conversion failed.'));
                resolve(new File([blob], 'signature.webp', { type: 'image/webp' }));
            }, 'image/webp', 0.92);
        };
        img.onerror = reject;
        img.src = URL.createObjectURL(file);
    });
};

export const validateSignatureImage = (file) => {
    if (!file) return { valid: false, error: "No file selected." };

    // Strictly block video, audio, application, pdf, etc.
    if (file.type.startsWith('video/')) {
        return { valid: false, error: "Security Block: Video files are not allowed. Please upload a signature image." };
    }

    if (!file.type.startsWith('image/')) {
        return { valid: false, error: "Invalid File: Only image formats (PNG, JPG, WEBP) are allowed for signature." };
    }

    // Strict 20MB limit (20,971,520 bytes)
    if (file.size > 20971520) {
        return { valid: false, error: "Size Limit Exceeded: Signature file size must not exceed 20 MB." };
    }

    return { valid: true };
};
