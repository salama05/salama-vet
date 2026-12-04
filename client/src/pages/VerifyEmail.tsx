import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

const VerifyEmail = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState('');

    useEffect(() => {
        const verify = async () => {
            try {
                const { data } = await api.get(`/auth/verify-email/${token}`);
                setStatus('success');
                setMessage(data.message);
                setTimeout(() => navigate('/login'), 3000);
            } catch (err: any) {
                setStatus('error');
                setMessage(err.response?.data?.message || 'فشل التحقق من البريد');
            }
        };
        verify();
    }, [token, navigate]);

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center rtl p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
                {status === 'loading' && (
                    <div className="flex flex-col items-center">
                        <Loader2 className="w-16 h-16 text-primary animate-spin mb-4" />
                        <h2 className="text-2xl font-bold">جاري التحقق...</h2>
                    </div>
                )}
                {status === 'success' && (
                    <div className="flex flex-col items-center">
                        <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
                        <h2 className="text-2xl font-bold text-green-600">تم التحقق بنجاح!</h2>
                        <p className="text-gray-600 mt-2">{message}</p>
                        <p className="text-sm text-gray-500 mt-4">سيتم تحويلك لصفحة الدخول خلال 3 ثوانٍ...</p>
                        <Link to="/login" className="mt-6 text-primary font-bold hover:underline">انتقل للدخول الآن</Link>
                    </div>
                )}
                {status === 'error' && (
                    <div className="flex flex-col items-center">
                        <XCircle className="w-16 h-16 text-red-500 mb-4" />
                        <h2 className="text-2xl font-bold text-red-600">فشل التحقق</h2>
                        <p className="text-gray-600 mt-2">{message}</p>
                        <Link to="/register" className="mt-6 bg-primary text-white px-6 py-2 rounded-lg">العودة للتسجيل</Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VerifyEmail;
