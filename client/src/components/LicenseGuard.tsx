import React, { useEffect, useState } from 'react';
import LoadingSpinner from './LoadingSpinner';
import ActivationModal from './ActivationModal';

const LicenseGuard = ({ children }: { children: React.ReactNode }) => {
    const [checking, setChecking] = useState(true);
    const [licenseStatus, setLicenseStatus] = useState<{ valid: boolean; message?: string }>({ valid: false });

    const checkLicense = async () => {
        // @ts-ignore
        const electronAPI = window.electron;
        if (!electronAPI) {
            // Running outside Electron (e.g., plain browser) — skip license check
            setLicenseStatus({ valid: true, message: 'Running outside Electron' });
            setChecking(false);
            return;
        }
        try {
            const status = await electronAPI.getLicenseStatus();
            setLicenseStatus(status);
        } catch (error) {
            console.error('Failed to check license', error);
            setLicenseStatus({ valid: false, message: 'License check failed' });
        } finally {
            setChecking(false);
        }
    };

    useEffect(() => {
        checkLicense();

        // Also listen for push updates from main process
        // @ts-ignore
        const electronAPI = window.electron;
        if (electronAPI?.onLicenseStatus) {
            electronAPI.onLicenseStatus((status: any) => {
                setLicenseStatus(status);
                setChecking(false);
            });
        }
    }, []);

    if (checking) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
                <LoadingSpinner />
            </div>
        );
    }

    if (!licenseStatus.valid) {
        return (
            <ActivationModal
                message={licenseStatus.message}
                onSuccess={() => {
                    setChecking(true);
                    checkLicense(); // Re-check after success
                }}
            />
        );
    }

    return <>{children}</>;
};

export default LicenseGuard;
