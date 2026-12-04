import { createContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import api from '../api/axios';

interface User {
    _id: string;
    username: string;
    role: string;
    clinicId: string;
    email?: string;
    isVerified?: boolean;
    plan?: string;
    licenseExpiresAt?: string | Date;
    licenseToken?: string;
}

interface AuthContextType {
    user: (User & { licenseStatus?: any }) | null;
    login: (userData: User) => void;
    logout: () => void;
    loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<(User & { licenseStatus?: any }) | null>(null);
    const [loading, setLoading] = useState(true);
    const [licenseStatus, setLicenseStatus] = useState<any>(null);

    useEffect(() => {
        // Listen for license status from Electron
        if ((window as any).electron?.onLicenseStatus) {
            (window as any).electron.onLicenseStatus((status: any) => {
                setLicenseStatus(status);
            });
        }

        const checkLoggedIn = async () => {
            if (localStorage.getItem('demo_mode') === 'true') {
                const storedUser = localStorage.getItem('demo_user');
                if (storedUser) {
                    try {
                        const parsed = JSON.parse(storedUser);
                        setUser({ ...parsed, role: 'demo' });
                        setLoading(false);
                        return;
                    } catch {
                        // Fall through to default demo user
                    }
                }
                setUser({
                    _id: 'demo-user-id',
                    username: 'demo',
                    role: 'demo',
                    clinicId: 'demo-clinic-id',
                    email: 'demo@salamavet.local',
                    isVerified: true,
                    plan: 'LIFETIME',
                });
                setLoading(false);
                return;
            }

            try {
                const { data } = await api.get('/auth/me');
                setUser(data);
            } catch (err) {
                setUser(null);
            } finally {
                setLoading(false);
            }
        };
        checkLoggedIn();
    }, []);

    const login = (userData: User) => {
        setUser(userData);
        // If we are in Electron, save the license token for offline use
        if (userData.licenseToken && (window as any).electron?.saveLicense) {
            (window as any).electron.saveLicense(userData.licenseToken);
        }
    };

    const logout = async () => {
        if (localStorage.getItem('demo_mode') === 'true') {
            localStorage.removeItem('demo_mode');
            localStorage.removeItem('demo_user');
            localStorage.removeItem('demo_token');
            setUser(null);
            return;
        }
        try {
            await api.get('/auth/logout');
            setUser(null);
        } catch (err) {
            console.error('Logout failed', err);
        }
    };

    return (
        <AuthContext.Provider value={{ user: user ? { ...user, licenseStatus } : null, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
