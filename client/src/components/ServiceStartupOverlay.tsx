import React, { useEffect, useState } from 'react';
import { Database, Server, AlertTriangle, Loader2, CheckCircle2 } from 'lucide-react';

interface ServiceStatus {
    service: 'mongodb' | 'server';
    status: 'starting' | 'ready' | 'error' | 'stopped';
    message?: string;
}

const ServiceStartupOverlay: React.FC = () => {
    const [mongoStatus, setMongoStatus] = useState<'starting' | 'ready' | 'error'>('starting');
    const [serverStatus, setServerStatus] = useState<'starting' | 'ready' | 'error'>('starting');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        if (!(window as any).electron) {
            setIsVisible(false); // Probably running in browser dev mode
            return;
        }

        const checkInitialStatus = async () => {
            const status = await (window as any).electron.getServiceStatus();
            if (status.mongodb === 'running') setMongoStatus('ready');
            if (status.server === 'running') setServerStatus('ready');
        };

        checkInitialStatus();

        const unsubscribe = (window as any).electron.onServiceStatus((data: ServiceStatus) => {
            if (data.service === 'mongodb') {
                if (data.status === 'ready') setMongoStatus('ready');
                if (data.status === 'error') {
                    setMongoStatus('error');
                    setErrorMessage(data.message || 'Failed to start database');
                }
            } else if (data.service === 'server') {
                if (data.status === 'ready') setServerStatus('ready');
                if (data.status === 'error') {
                    setServerStatus('error');
                    setErrorMessage(data.message || 'Failed to start server');
                }
            }
        });

        return () => {
            // Unsubscribe if electron bridge supports it, otherwise just leave it
        };
    }, []);

    useEffect(() => {
        if (mongoStatus === 'ready' && serverStatus === 'ready') {
            const timer = setTimeout(() => setIsVisible(false), 800);
            return () => clearTimeout(timer);
        }
    }, [mongoStatus, serverStatus]);

    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900 text-white select-none">
            <div className="w-full max-w-md p-8 bg-slate-800 rounded-2xl shadow-2xl border border-slate-700">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-blue-500/20">
                        <Server className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold">Salama VET</h1>
                    <p className="text-slate-400 mt-2">Initializing services...</p>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-xl border border-slate-600">
                        <div className="flex items-center space-x-3">
                            <Database className="w-5 h-5 text-blue-400" />
                            <span className="font-medium">Database (MongoDB)</span>
                        </div>
                        {mongoStatus === 'starting' && <Loader2 className="w-5 h-5 animate-spin text-blue-400" />}
                        {mongoStatus === 'ready' && <CheckCircle2 className="w-5 h-5 text-green-400" />}
                        {mongoStatus === 'error' && <AlertTriangle className="w-5 h-5 text-red-400" />}
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-xl border border-slate-600">
                        <div className="flex items-center space-x-3">
                            <Server className="w-5 h-5 text-purple-400" />
                            <span className="font-medium">Backend Server</span>
                        </div>
                        {serverStatus === 'starting' && <Loader2 className="w-5 h-5 animate-spin text-purple-400" />}
                        {serverStatus === 'ready' && <CheckCircle2 className="w-5 h-5 text-green-400" />}
                        {serverStatus === 'error' && <AlertTriangle className="w-5 h-5 text-red-400" />}
                    </div>
                </div>

                {errorMessage && (
                    <div className="mt-8 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
                        <div className="flex items-start space-x-2">
                            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                            <div>
                                <p className="font-bold">Startup Error</p>
                                <p>{errorMessage}</p>
                            </div>
                        </div>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-4 w-full py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors"
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="mt-8 text-center">
                    <p className="text-xs text-slate-500 italic">Please wait while we prepare your environment.</p>
                </div>
            </div>
        </div>
    );
};

export default ServiceStartupOverlay;
