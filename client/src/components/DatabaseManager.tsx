import React, { useState, useEffect } from 'react';
import axios from '../api/axios';
import { Download, Upload, Server, RefreshCw } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { useContext } from 'react';

interface Backup {
    name: string;
    createdAt: string;
}

const DatabaseManager: React.FC = () => {
    const { user } = useContext(AuthContext)!;
    const [backups, setBackups] = useState<Backup[]>([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const fetchBackups = async () => {
        try {
            const { data } = await axios.get('/database/backups');
            setBackups(data);
        } catch (error) {
            console.error('Failed to fetch backups', error);
        }
    };

    useEffect(() => {
        fetchBackups();
    }, []);

    const handleCreateBackup = async () => {
        if (user?.role === 'demo') {
            alert('عذراً، هذه العملية غير متاحة في نسخة الديمو.');
            return;
        }
        setLoading(true);
        setMessage(null);
        try {
            await axios.post('/database/backup');
            setMessage({ type: 'success', text: 'تم إنشاء النسخة الاحتياطية بنجاح!' });
            fetchBackups();
        } catch (error) {
            setMessage({ type: 'error', text: 'فشل إنشاء النسخة الاحتياطية.' });
        } finally {
            setLoading(false);
        }
    };

    const handleRestoreBackup = async (folderName: string) => {
        if (user?.role === 'demo') {
            alert('عذراً، هذه العملية غير متاحة في نسخة الديمو.');
            return;
        }
        if (!confirm(`هل أنت متأكد من أنك تريد الاستعادة من ${folderName}؟ سيتم استبدال البيانات الحالية.`)) return;

        setLoading(true);
        setMessage(null);
        try {
            await axios.post('/database/restore', { folderName });
            setMessage({ type: 'success', text: 'تم استعادة قاعدة البيانات بنجاح!' });
            window.location.reload(); // Reload to reflect changes
        } catch (error) {
            setMessage({ type: 'error', text: 'فشلت عملية الاستعادة.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-100 rtl">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <Server className="w-8 h-8 text-indigo-600" />
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">مدير قاعدة البيانات</h2>
                        <p className="text-sm text-gray-500">إدارة النسخ الاحتياطي والاستعادة المحلية</p>
                    </div>
                </div>
                <button
                    onClick={handleCreateBackup}
                    disabled={loading}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                >
                    {loading ? <RefreshCw className="animate-spin w-4 h-4" /> : <Download className="w-4 h-4" />}
                    إنشاء نسخة احتياطية
                </button>
            </div>

            {message && (
                <div className={`p-4 mb-4 rounded-lg flex items-center gap-2 text-sm font-medium ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                    {message.text}
                </div>
            )}

            <div className="space-y-3">
                <h3 className="font-semibold text-gray-700">النسخ الاحتياطية المتاحة</h3>
                {backups.length === 0 ? (
                    <p className="text-gray-500 text-sm italic">لا توجد نسخ احتياطية متاحة.</p>
                ) : (
                    <div className="border rounded-lg divide-y">
                        {backups.map((backup) => (
                            <div key={backup.name} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                                <div>
                                    <p className="font-medium text-gray-800">{backup.name}</p>
                                    <p className="text-xs text-gray-500">
                                        {new Date(backup.createdAt).toLocaleString('ar-DZ')}
                                    </p>
                                </div>
                                <button
                                    onClick={() => handleRestoreBackup(backup.name)}
                                    disabled={loading}
                                    className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded transition-colors"
                                >
                                    <Upload className="w-4 h-4" />
                                    استعادة
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default DatabaseManager;
