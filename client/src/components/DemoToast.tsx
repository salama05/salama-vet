import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export const DEMO_BLOCKED_EVENT = 'salama:demo-blocked';
export const DEFAULT_DEMO_BLOCKED_MSG =
    'هذه نسخة تجريبية (للعرض فقط): العمليات مثل الإضافة أو التعديل أو الحذف غير مفعّلة ولا يتم حفظها فعلياً.';

export const triggerDemoBlockedToast = (message = DEFAULT_DEMO_BLOCKED_MSG) => {
    window.dispatchEvent(new CustomEvent(DEMO_BLOCKED_EVENT, { detail: { message } }));
};

const DemoToast = () => {
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;

        const handler = (event: Event) => {
            const customEvent = event as CustomEvent<{ message?: string }>;
            setToastMessage(customEvent.detail?.message || DEFAULT_DEMO_BLOCKED_MSG);
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
                setToastMessage(null);
            }, 4500);
        };

        window.addEventListener(DEMO_BLOCKED_EVENT, handler);
        return () => {
            window.removeEventListener(DEMO_BLOCKED_EVENT, handler);
            if (timer) clearTimeout(timer);
        };
    }, []);

    if (!toastMessage) return null;

    return (
        <div
            role="alert"
            className="fixed bottom-6 left-6 z-50 max-w-md rtl animate-fade-in-up"
        >
            <div className="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-amber-50 dark:bg-slate-800 border border-amber-300 dark:border-amber-700/60 shadow-xl text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="text-sm font-medium leading-relaxed flex-1">{toastMessage}</p>
                <button
                    type="button"
                    onClick={() => setToastMessage(null)}
                    className="p-1 rounded-lg text-amber-700/70 hover:text-amber-900 dark:text-amber-300/70 dark:hover:text-amber-100 transition-colors"
                    aria-label="إغلاق التنبيه"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

export default DemoToast;
