import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import { Stethoscope } from 'lucide-react';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useContext(AuthContext)!;
    const navigate = useNavigate();

    const performLogin = async (loginUsername: string, loginPassword: string) => {
        setError('');
        setIsLoading(true);
        try {
            const { data } = await api.post('/auth/login', {
                username: loginUsername,
                password: loginPassword,
            });
            login(data);
            navigate('/');
        } catch (err: any) {
            if (!err.response) {
                setError('تعذر الاتصال بالخادم. يرجى التأكد من تشغيل الخادم والمحاولة مرة أخرى.');
            } else if (err.response.status === 401) {
                setError(
                    err.response.data?.message === 'Please verify your email first'
                        ? 'يرجى تفعيل البريد الإلكتروني أولاً'
                        : 'اسم المستخدم أو كلمة المرور غير صحيحة'
                );
            } else if (err.response.status >= 500) {
                setError('حدث خطأ في الخادم. يرجى المحاولة لاحقاً.');
            } else {
                setError(err.response.data?.message || 'فشل تسجيل الدخول');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await performLogin(username, password);
    };

    const activateOfflineDemo = (demoUser: string) => {
        const offlineUser = {
            _id: 'demo-user-id',
            username: demoUser,
            role: 'demo',
            clinicId: 'demo-clinic-id',
            email: 'demo@salamavet.local',
            isVerified: true,
            plan: 'LIFETIME',
        };
        localStorage.setItem('demo_mode', 'true');
        localStorage.setItem('demo_token', 'offline-demo-jwt-token');
        localStorage.setItem('demo_user', JSON.stringify(offlineUser));
        login(offlineUser);
        navigate('/');
    };

    const handleDemoLogin = () => {
        const demoUser = import.meta.env.VITE_DEMO_USERNAME || 'demo';
        setUsername(demoUser);
        setPassword(import.meta.env.VITE_DEMO_PASSWORD || 'demo123');
        setError('');
        activateOfflineDemo(demoUser);
    };

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center rtl">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                        <Stethoscope className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800">تسجيل الدخول</h2>
                    <p className="text-gray-500 mt-2">نظام إدارة العيادة البيطرية</p>
                </div>

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-6 text-sm text-center border border-red-100">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">اسم المستخدم</label>
                        <input
                            type="text"
                            required
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                            placeholder="admin"
                        />
                    </div>

                    <div>
                        <div className="flex justify-between mb-2">
                            <label className="block text-sm font-medium text-gray-700">كلمة المرور</label>
                            <Link to="/forgot-password" className="text-sm text-primary hover:underline">نسيت كلمة المرور؟</Link>
                        </div>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                            placeholder="••••••••"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-primary hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-colors shadow-sm"
                    >
                        {isLoading ? 'جاري تسجيل الدخول...' : 'دخول'}
                    </button>
                </form>

                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-white text-gray-500">أو</span>
                    </div>
                </div>

                <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleDemoLogin}
                    className="w-full bg-gray-50 hover:bg-gray-100 disabled:opacity-50 text-gray-700 font-semibold py-3 rounded-lg border border-gray-300 transition-colors flex items-center justify-center gap-2"
                >
                    <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
                    تجربة العرض التجريبي (Demo)
                </button>

                <div className="mt-6 text-center">
                    <p className="text-sm text-gray-600">
                        ليس لديك حساب؟{' '}
                        <button
                            onClick={() => navigate('/register')}
                            className="text-primary font-bold hover:underline"
                        >
                            إنشاء حساب جديد
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
