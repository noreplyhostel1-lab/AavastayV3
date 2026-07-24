export const detectMode = (keyId) => {
    if (!keyId) return null;
    if (keyId.startsWith('rzp_live_')) return 'live';
    if (keyId.startsWith('rzp_test_')) return 'test';
    return 'invalid';
};

export const sanitizeKeyInput = (value) => {
    // Razorpay keys should not contain spaces
    return value.replace(/\s/g, '');
};

export const validateKeys = (keyId, keySecret, detectedMode) => {
    if (!keyId.trim()) {
        return 'Enter your Razorpay Key ID';
    }
    if (!keySecret.trim()) {
        return 'Enter your Razorpay Key Secret';
    }
    if (detectedMode === 'invalid') {
        return 'Key ID must start with rzp_test_ or rzp_live_';
    }
    return null;
};
