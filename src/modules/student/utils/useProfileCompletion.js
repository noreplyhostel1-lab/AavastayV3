import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/services/supabase';
import { fireConfetti } from './confetti';

/**
 * useProfileCompletion — calls get_profile_completion RPC once on mount.
 * Fires confetti if 100% AND user hasn't seen it yet this session.
 */
export function useProfileCompletion() {
    const [completion, setCompletion] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showTracker, setShowTracker] = useState(true);
    const firedRef = useRef(false);

    useEffect(() => {
        let cancelled = false;

        const fetch = async () => {
            const { data, error } = await supabase.rpc('get_profile_completion');
            if (!cancelled && !error && data) {
                setCompletion(data);

                // Fire confetti once per session on 100%
                if (data.percentage === 100) {
                    if (!firedRef.current) {
                        const key = 'confetti_shown';
                        if (!sessionStorage.getItem(key)) {
                            sessionStorage.setItem(key, '1');
                            firedRef.current = true;
                            setTimeout(() => fireConfetti(), 600);
                        }
                    }

                    // Handle strictly 2 min UI removal
                    const tKey = 'profile_completed_at';
                    let completedAt = localStorage.getItem(tKey);
                    if (!completedAt) {
                        completedAt = Date.now().toString();
                        localStorage.setItem(tKey, completedAt);
                    }

                    const elapsed = Date.now() - parseInt(completedAt, 10);
                    const TWO_MINUTES = 2 * 60 * 1000;

                    if (elapsed >= TWO_MINUTES) {
                        setShowTracker(false);
                    } else {
                        setShowTracker(true);
                        setTimeout(() => {
                            if (!cancelled) setShowTracker(false);
                        }, TWO_MINUTES - elapsed);
                    }
                } else {
                    // Reset if profile somehow becomes incomplete again
                    localStorage.removeItem('profile_completed_at');
                    setShowTracker(true);
                }
            }
            if (!cancelled) setLoading(false);
        };

        fetch();
        return () => { cancelled = true; };
    }, []);

    return { completion, loading, showTracker };
}
