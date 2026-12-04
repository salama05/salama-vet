import React, { useState } from 'react';
import { Key, Lock, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

interface ActivationModalProps {
    message?: string;
    onSuccess: () => void;
}

const ActivationModal: React.FC<ActivationModalProps> = ({ message, onSuccess }) => {
    const [activationCode, setActivationCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activationCode.trim()) return;

        setLoading(true);
        setError(null);

        try {
            // 1. Activate on Server (Updates DB for immediate session usage)
            // Use fetch or axios. Using fetch to avoid import issues if axios not set up in component
            const response = await fetch('http://localhost:5000/api/license/activate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ licenseKey: activationCode })
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.message || 'Activation failed on server');
            }

            const data = await response.json();

            // 2. Save license locally for persistence (Save the JWT token, not the human code!)
            // @ts-ignore
            const result = await window.electron.saveLicense(data.licenseToken || activationCode);

            if (result.valid) {
                onSuccess();
            } else {
                setError(result.message || 'Invalid activation code');
            }
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Failed to verify license. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-gray-900/95 backdrop-blur-md flex items-center justify-center p-4 rtl">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-blue-100">
                <div className="bg-blue-600 p-8 flex justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-indigo-700 opacity-90"></div>
                    <div className="bg-white/20 p-4 rounded-full relative z-10 backdrop-blur-sm shadow-inner border border-white/30">
                        <Key className="w-12 h-12 text-white" />
                    </div>
                </div>

                <div className="p-8">
                    <div className="text-center mb-6">
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">تفعيل المنتج</h2>
                        <p className="text-gray-500 text-sm">أدخل رمز التفعيل الخاص بك للاستمرار</p>
                    </div>

                    {message && (
                        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl flex items-center gap-3 mb-6">
                            <AlertCircle className="w-5 h-5 flex-shrink-0" />
                            <span className="text-sm font-medium">{message}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="relative">
                            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                                <Lock className="w-5 h-5 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={activationCode}
                                onChange={(e) => setActivationCode(e.target.value)}
                                className="w-full pr-12 pl-4 py-4 bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 text-lg font-mono rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow text-center tracking-widest uppercase"
                                placeholder="XXXX-XXXX-XXXX-XXXX"
                                disabled={loading}
                            />
                        </div>

                        {error && (
                            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-medium animate-pulse">
                                <AlertCircle className="w-4 h-4" />
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !activationCode}
                            className={`
                                w-full py-4 rounded-xl text-white font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all
                                ${loading || !activationCode
                                    ? 'bg-gray-300 cursor-not-allowed text-gray-500'
                                    : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/25 active:scale-[0.98]'
                                }
                            `}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-6 h-6 animate-spin" />
                                    <span>جاري التحقق...</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircle className="w-6 h-6" />
                                    <span>تفعيل الآن</span>
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                        <p className="text-xs text-gray-400">
                            معرف الجهاز: <span className="font-mono text-gray-500 select-all">Current-Machine-ID</span>
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                            للدعم الفني: support@salama-vet.com
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ActivationModal;
