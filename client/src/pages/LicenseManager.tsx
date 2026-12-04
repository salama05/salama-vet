import React, { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { Key, Plus, Copy, CheckCircle, XCircle, RefreshCw, Layers } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { AuthContext } from '../context/AuthContext';

interface ActivationCode {
    _id: string;
    code: string;
    plan: 'YEARLY' | 'LIFETIME';
    used: boolean;
    usedBy?: string;
    activatedAt?: string;
    expiresAt?: string;
    createdAt: string;
}

const LicenseManager = () => {
    const { user } = useContext(AuthContext)!;
    const [codes, setCodes] = useState<ActivationCode[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [count, setCount] = useState(5);
    const [plan, setPlan] = useState<'YEARLY' | 'LIFETIME'>('YEARLY');
    const [copySuccess, setCopySuccess] = useState<string | null>(null);

    const fetchCodes = async () => {
        try {
            setLoading(true);
            const { data } = await api.get('/license/list');
            setCodes(data);
        } catch (error) {
            console.error('Failed to fetch codes', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCodes();
    }, []);

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (user?.role === 'demo') {
            alert('عذراً، هذه العملية غير متاحة في نسخة الديمو.');
            return;
        }
        try {
            setGenerating(true);
            await api.post('/license/generate', { count, plan });
            setShowModal(false);
            fetchCodes();
        } catch (error) {
            console.error('Failed to generate codes', error);
        } finally {
            setGenerating(false);
        }
    };

    const copyToClipboard = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopySuccess(code);
        setTimeout(() => setCopySuccess(null), 2000);
    };

    if (loading && codes.length === 0) return <LoadingSpinner />;

    return (
        <div className="p-6 rtl">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Key className="w-6 h-6 text-primary" />
                        إدارة تراخيص النظام
                    </h1>
                    <p className="text-gray-500">توليد ومراقبة أكواد تفعيل البرنامج</p>
                </div>
                <button
                    onClick={() => {
                        if (user?.role === 'demo') {
                            alert('عذراً، هذه العملية غير متاحة في نسخة الديمو.');
                            return;
                        }
                        setShowModal(true);
                    }}
                    className="bg-primary hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-md"
                >
                    <Plus className="w-5 h-5" />
                    توليد أكواد جديدة
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-right">
                    <thead className="bg-gray-50 text-gray-600 border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-4 text-sm font-semibold">الكود</th>
                            <th className="px-6 py-4 text-sm font-semibold">الخطة</th>
                            <th className="px-6 py-4 text-sm font-semibold">الحالة</th>
                            <th className="px-6 py-4 text-sm font-semibold">تاريخ التفعيل</th>
                            <th className="px-6 py-4 text-sm font-semibold">تاريخ الانتهاء</th>
                            <th className="px-6 py-4 text-sm font-semibold">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {codes.map((code) => (
                            <tr key={code._id} className="hover:bg-gray-50/50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <code className="bg-gray-100 px-2 py-1 rounded font-mono text-sm">{code.code}</code>
                                        <button
                                            onClick={() => copyToClipboard(code.code)}
                                            className="text-gray-400 hover:text-primary transition-colors"
                                        >
                                            {copySuccess === code.code ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${code.plan === 'LIFETIME' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'
                                        }`}>
                                        {code.plan === 'LIFETIME' ? 'مدى الحياة' : 'سنوي'}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    {code.used ? (
                                        <div className="flex items-center gap-1 text-red-500 text-xs font-bold">
                                            <XCircle className="w-4 h-4" />
                                            مستخدم
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1 text-green-600 text-xs font-bold">
                                            <CheckCircle className="w-4 h-4" />
                                            متاح
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
                                    {code.activatedAt ? new Date(code.activatedAt).toLocaleDateString('ar-EG') : '-'}
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
                                    {code.expiresAt ? new Date(code.expiresAt).toLocaleDateString('ar-EG') : 'لا ينتهي'}
                                </td>
                                <td className="px-6 py-4">
                                    {!code.used && (
                                        <button className="text-gray-400 hover:text-red-500 transition-colors">
                                            {/* Delete option if needed */}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {codes.length === 0 && (
                    <div className="p-12 text-center text-gray-500">
                        لا توجد أكواد حالياً. اضغط على "توليد أكواد جديدة" للبدء.
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm rtl">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                                <Plus className="w-6 h-6 text-primary" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900">توليد أكواد تفعيل جديدة</h3>
                        </div>
                        <form onSubmit={handleGenerate} className="p-6 space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">نوع الخطة</label>
                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setPlan('YEARLY')}
                                        className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${plan === 'YEARLY' ? 'border-primary bg-primary/5 text-primary' : 'border-gray-100 text-gray-500 hover:border-gray-200'
                                            }`}
                                    >
                                        <RefreshCw className="w-6 h-6" />
                                        <span className="font-bold">سنوي</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPlan('LIFETIME')}
                                        className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${plan === 'LIFETIME' ? 'border-purple-500 bg-purple-50 text-purple-600' : 'border-gray-100 text-gray-500 hover:border-gray-200'
                                            }`}
                                    >
                                        <Layers className="w-6 h-6" />
                                        <span className="font-bold">مدى الحياة</span>
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">عدد الأكواد المطلوبة</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="50"
                                    value={count}
                                    onChange={(e) => setCount(parseInt(e.target.value))}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                />
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="submit"
                                    disabled={generating}
                                    className="flex-1 bg-primary hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg disabled:opacity-50"
                                >
                                    {generating ? 'جاري التوليد...' : 'تأكيد التوليد'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-xl transition-all"
                                >
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LicenseManager;
