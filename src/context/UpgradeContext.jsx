import React, { createContext, useContext, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import UpgradeModal from '../components/UpgradeModal';

const UpgradeContext = createContext({});

export const UpgradeProvider = ({ children }) => {
    const navigate = useNavigate();
    const [modalState, setModalState] = useState({
        isOpen: false,
        title: '',
        description: ''
    });

    const triggerUpgrade = useCallback((title, description) => {
        setModalState({
            isOpen: true,
            title: title || 'Upgrade Your Subscription',
            description: description || 'This feature requires an active premium subscription. Upgrade your plan to unlock powerful tools and scale your hostel management.'
        });
    }, []);

    const closeUpgrade = useCallback(() => {
        setModalState(prev => ({ ...prev, isOpen: false }));
    }, []);

    const handleUpgradeClick = useCallback(() => {
        closeUpgrade();
        navigate('/pricing');
    }, [closeUpgrade, navigate]);

    return (
        <UpgradeContext.Provider value={{ triggerUpgrade, closeUpgrade, handleUpgradeClick }}>
            {children}
            <UpgradeModal
                isOpen={modalState.isOpen}
                onClose={closeUpgrade}
                title={modalState.title}
                description={modalState.description}
                onUpgrade={handleUpgradeClick}
            />
        </UpgradeContext.Provider>
    );
};

export const useUpgrade = () => useContext(UpgradeContext);