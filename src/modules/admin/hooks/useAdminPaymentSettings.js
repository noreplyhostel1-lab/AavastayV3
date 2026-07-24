import { useState, useEffect, useCallback } from 'react';
import { getRazorpayKeyId, getPaymentGatewayOnboardingStatus, saveRazorpayKeys } from '@/services/settingsService';
import { detectMode, validateKeys, sanitizeKeyInput } from '../utils/paymentSettingsUtils';

export function useAdminPaymentSettings() {
    const [toastConfig, setToastConfig] = useState(null);

    // Form
    const [keyId, setKeyId] = useState('');
    const [keySecret, setKeySecret] = useState('');
    const [showSecret, setShowSecret] = useState(false);
    const [saving, setSaving] = useState(false);

    // Existing config loaded from DB
    const [existingConfig, setExistingConfig] = useState(null);
    const [onboardingStatus, setOnboardingStatus] = useState(null);
    const [loadingConfig, setLoadingConfig] = useState(true);

    const detectedMode = detectMode(keyId);

    const loadExistingConfig = useCallback(async (abortSignal) => {
        setLoadingConfig(true);
        try {
            const configData = await getRazorpayKeyId();
            if (abortSignal?.aborted) return;
            
            if (configData && configData.key_id) {
                setExistingConfig({
                    ...configData,
                    is_live_mode: configData.key_id?.startsWith('rzp_live_')
                });
            }

            const onboardingData = await getPaymentGatewayOnboardingStatus();
            if (abortSignal?.aborted) return;
            
            if (onboardingData) {
                setOnboardingStatus(onboardingData);
            }
        } catch (_) {
            // No config yet — that's fine
        } finally {
            if (!abortSignal?.aborted) {
                setLoadingConfig(false);
            }
        }
    }, []);

    useEffect(() => {
        const abortController = new AbortController();
        loadExistingConfig(abortController.signal);
        
        return () => {
            abortController.abort();
        };
    }, [loadExistingConfig]);

    const handleKeyIdChange = useCallback((value) => {
        setKeyId(sanitizeKeyInput(value));
    }, []);

    const handleKeySecretChange = useCallback((value) => {
        setKeySecret(sanitizeKeyInput(value));
    }, []);

    const handleSave = useCallback(async () => {
        const validationError = validateKeys(keyId, keySecret, detectedMode);
        if (validationError) {
            setToastConfig({ message: validationError, type: 'error' });
            return;
        }

        setSaving(true);
        try {
            await saveRazorpayKeys(keyId.trim(), keySecret.trim(), detectedMode === 'live');
            setToastConfig({ message: 'Keys saved securely. Gateway is active.', type: 'success' });
            setKeySecret(''); 
            setKeyId('');
            await loadExistingConfig();
        } catch (err) {
            setToastConfig({ message: err.message || 'Failed to save keys', type: 'error' });
        } finally {
            setSaving(false);
        }
    }, [keyId, keySecret, detectedMode, loadExistingConfig]);

    const isConfigured = !!existingConfig;
    const configuredMode = existingConfig?.is_live_mode ? 'live' : 'test';

    return {
        toastConfig,
        setToastConfig,
        keyId,
        handleKeyIdChange,
        keySecret,
        handleKeySecretChange,
        showSecret,
        setShowSecret,
        saving,
        existingConfig,
        onboardingStatus,
        loadingConfig,
        detectedMode,
        isConfigured,
        configuredMode,
        handleSave
    };
}
