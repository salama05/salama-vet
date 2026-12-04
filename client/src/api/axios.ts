import axios from 'axios';
import { getDemoMockResponse } from './demoMockData';
import { triggerDemoBlockedToast } from '../components/DemoToast';

const api = axios.create({
    baseURL: window.location.protocol === 'file:' || window.navigator.userAgent.includes('Electron')
        ? 'http://localhost:5000/api'
        : (import.meta.env.MODE === 'production' ? '/api' : 'http://localhost:5000/api'),
    withCredentials: true,
});

const isDemoSession = () => {
    if (localStorage.getItem('demo_mode') === 'true') return true;
    try {
        const storedUser = localStorage.getItem('demo_user');
        if (storedUser) {
            const parsed = JSON.parse(storedUser);
            return parsed?.role === 'demo' || parsed?.clinicId === 'demo-clinic-id';
        }
    } catch {
        // ignore
    }
    return false;
};

api.interceptors.request.use((config) => {
    if (isDemoSession()) {
        const method = (config.method || 'GET').toUpperCase();
        const url = config.url || '';
        const isWriteMethod = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

        let parsedBody = config.data;
        if (typeof parsedBody === 'string') {
            try {
                parsedBody = JSON.parse(parsedBody);
            } catch {
                // ignore
            }
        }

        if (isWriteMethod && !url.includes('/auth/')) {
            const actionLabel =
                method === 'POST' ? 'تمت الإضافة' : method === 'DELETE' ? 'تم الحذف' : 'تم التعديل';
            triggerDemoBlockedToast(
                `${actionLabel} مؤقتاً في النسخة التجريبية (تعود البيانات لحالتها الأصلية عند إعادة تحميل الصفحة).`
            );
        }

        config.adapter = async () => ({
            data: getDemoMockResponse(method, url, parsedBody),
            status: 200,
            statusText: 'OK',
            headers: {},
            config,
        });
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && !isDemoSession()) {
            const requestUrl = error.config?.url || '';
            // Don't intercept auth routes — AuthContext handles /auth/me 401 itself
            const isAuthRoute = requestUrl.includes('/auth/');
            if (!isAuthRoute && !window.location.pathname.includes('/login')) {
                api.get('/auth/logout').catch(() => { }); // Best-effort cookie clear
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;
