import { useState, useEffect, useCallback } from 'react';
import { getMessMenuForHostel, saveMessMenuBulk } from '@/services/messMenuService';
import { DAYS, MEALS, DEFAULT_ITEMS, DEFAULT_TIMINGS } from '../utils/messConstants.jsx';

export function useMessMenu() {
    const [selectedHostels, setSelectedHostels] = useState([]);
    const [activeDay, setActiveDay] = useState('Monday');
    const [mealTimings, setMealTimings] = useState(DEFAULT_TIMINGS);
    const [saving, setSaving] = useState(false);
    const [loadingData, setLoadingData] = useState(false);

    const getEmptyMenu = useCallback(() => {
        const empty = {};
        DAYS.forEach(day => {
            empty[day] = {};
            MEALS.forEach(meal => {
                empty[day][meal.id] = '';
            });
        });
        return empty;
    }, []);

    const [menuData, setMenuData] = useState(getEmptyMenu);

    useEffect(() => {
        const fetchMenuData = async () => {
            if (selectedHostels.length === 1) {
                setLoadingData(true);
                try {
                    const data = await getMessMenuForHostel(selectedHostels[0]);
                    if (data) {
                        setMenuData(data.menu || getEmptyMenu());
                        setMealTimings(data.mealTimings || DEFAULT_TIMINGS);
                    }
                } catch (err) {
                    console.error("Failed to fetch menu:", err);
                    alert("Failed to load existing menu. Please try again.");
                } finally {
                    setLoadingData(false);
                }
            } else if (selectedHostels.length === 0) {
                setMenuData(getEmptyMenu());
                setMealTimings(DEFAULT_TIMINGS);
            }
        };
        fetchMenuData();
    }, [selectedHostels, getEmptyMenu]);

    const handleHostelToggle = (id) => {
        if (selectedHostels.includes(id)) {
            setSelectedHostels(selectedHostels.filter(hId => hId !== id));
        } else {
            setSelectedHostels([...selectedHostels, id]);
        }
    };

    const handleTimingChange = (meal, type, value) => {
        setMealTimings(prev => ({
            ...prev,
            [meal]: { ...prev[meal], [type]: value }
        }));
    };

    const handleMenuChange = (day, meal, value) => {
        setMenuData(prev => ({
            ...prev,
            [day]: { ...prev[day], [meal]: value }
        }));
    };

    const fillDefaults = () => {
        const updatedMenu = { ...menuData };
        DAYS.forEach(day => {
            MEALS.forEach(meal => {
                updatedMenu[day] = {
                    ...updatedMenu[day],
                    [meal.id]: DEFAULT_ITEMS[meal.id]
                };
            })
        });
        setMenuData(updatedMenu);
    };

    const handleSaveMenu = async () => {
        if (selectedHostels.length === 0) return;

        setSaving(true);
        try {
            const data = await saveMessMenuBulk(selectedHostels, menuData, mealTimings);
            alert(data.message || 'Menu applied successfully!');
        } catch (err) {
            console.error(err);
            alert("Error saving menu: " + (err.message || 'Validation failed. Check timings.'));
        } finally {
            setSaving(false);
        }
    };

    const isEditorDisabled = selectedHostels.length === 0 || loadingData;

    return {
        selectedHostels,
        activeDay, setActiveDay,
        mealTimings,
        saving,
        loadingData,
        menuData,
        isEditorDisabled,
        handleHostelToggle,
        handleTimingChange,
        handleMenuChange,
        fillDefaults,
        handleSaveMenu
    };
}
