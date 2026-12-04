import React, { useState } from 'react';
import api from '../api/axios';
import { Mail, ArrowRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');
        setError('');
        try {
            await api.post('/auth/forgot-password', { email });
            setStatus('success');
        } catch (err: any) {
            setError(err.response?.data?.message || 'حدث خطأ ما');
            setStatus('idle');
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center rtl p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Mail className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-2xl font-bold">نسيت كلمة المرور؟</h2>
                    <p className="text-gray-500 mt-2">أدخل بريدك الإلكتروني وسنرسل لك رابطاً لاستعادتها</p>
                </div>

                {status === 'success' ? (
                    <div className="text-center">
                        <div className="bg-green-50 text-green-700 p-4 rounded-lg mb-6 text-sm border border-green-100">
                            تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني بنجاح.
                        </div>
                        <Link to="/login" className="inline-flex items-center gap-2 text-primary font-bold hover:underline">
                            <ArrowRight className="w-4 h-4" />
                            العودة لتسجيل الدخول
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && (
                            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center border border-red-100">
                                {error}
                            </div>
                        )}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                                placeholder="example@mail.com"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={status === 'loading'}
                            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                        >
                            {status === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'إرسال رابط الاستعادة'}
                        </button>
                        <div className="text-center mt-4">
                            <Link to="/login" className="text-sm text-gray-500 hover:text-primary">تذكرت كلمة المرور؟ دخول</Link>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ForgotPassword;
