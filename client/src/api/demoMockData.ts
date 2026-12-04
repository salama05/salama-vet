// In-memory only (never persisted to localStorage) — starts clean and resets on page refresh
let mockCustomers: any[] = [];
let mockSuppliers: any[] = [];
let mockProducts: any[] = [];
let mockPurchases: any[] = [];
let mockAppointments: any[] = [];
let mockSales: any[] = [];
let mockTreatments: any[] = [];
let mockConsumedProducts: any[] = [];
let mockOpeningStocks: any[] = [];

const resolveRef = (list: any[], idOrObj: any, fallbackName: string) => {
    if (!idOrObj) return { _id: '', name: fallbackName };
    if (typeof idOrObj === 'object' && idOrObj.name) return idOrObj;
    const found = list.find((item) => item._id === idOrObj);
    return found ? { _id: found._id, name: found.name } : { _id: String(idOrObj), name: fallbackName };
};

const buildDashboard = () => {
    const totalSalesValue = mockSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const totalPurchasesValue = mockPurchases.reduce((sum, p) => sum + (Number(p.total) || 0), 0);
    const expiryLimit = new Date();
    expiryLimit.setDate(expiryLimit.getDate() + 30);

    return {
        stats: {
            totalProducts: mockProducts.length,
            totalSalesValue,
            totalPurchasesValue,
        },
        warnings: {
            lowStock: mockProducts.filter((p) => (Number(p.quantity) || 0) <= (Number(p.minLimit) || 5)),
            expiring: mockProducts.filter((p) => p.expiryDate && new Date(p.expiryDate) <= expiryLimit),
        },
        appointments: mockAppointments,
        recent: {
            sales: mockSales.slice(0, 5),
            purchases: mockPurchases.slice(0, 5),
        },
    };
};

const handleCrud = (
    list: any[],
    setList: (next: any[]) => void,
    method: string,
    id: string | undefined,
    body: any,
    transform: (payload: any, existing?: any) => any
) => {
    if (method === 'GET') return [...list];
    if (method === 'POST') {
        const created = {
            _id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            ...transform(body || {}),
        };
        setList([created, ...list]);
        return created;
    }
    if (method === 'PUT' || method === 'PATCH') {
        let updatedItem: any = null;
        setList(
            list.map((item) => {
                if (item._id !== id) return item;
                updatedItem = { ...item, ...transform(body || {}, item) };
                return updatedItem;
            })
        );
        return updatedItem || { _id: id, ...(body || {}) };
    }
    if (method === 'DELETE') {
        setList(list.filter((item) => item._id !== id));
        return { message: 'Deleted in demo mode', success: true };
    }
    return { success: true };
};

export function getDemoMockResponse(method: string, url: string, body?: any): any {
    const cleanUrl = url.split('?')[0].replace(/^\/api/, '');
    const upperMethod = method.toUpperCase();
    const parts = cleanUrl.split('/').filter(Boolean);
    const resource = parts[0];
    const resourceId = parts[1];
    const subResource = parts[2];
    const subId = parts[3];

    if (cleanUrl === '/dashboard' && upperMethod === 'GET') {
        return buildDashboard();
    }

    if (cleanUrl === '/analysis' && upperMethod === 'GET') {
        return {
            monthlyStats: [],
            topProducts: [],
            topPurchasedProducts: [],
            topTreatments: [],
        };
    }

    if (cleanUrl === '/auth/me') {
        const stored = localStorage.getItem('demo_user');
        return stored
            ? { ...JSON.parse(stored), role: 'demo' }
            : { _id: 'demo-user-id', username: 'demo', role: 'demo', clinicId: 'demo-clinic-id', plan: 'LIFETIME', isVerified: true };
    }

    if (resource === 'products') {
        return handleCrud(mockProducts, (next) => { mockProducts = next; }, upperMethod, resourceId, body, (b, ex) => ({
            quantity: ex?.quantity ?? 0,
            minLimit: b.minLimit ?? ex?.minLimit ?? 5,
            ...b,
        }));
    }

    if (resource === 'purchases') {
        return handleCrud(mockPurchases, (next) => { mockPurchases = next; }, upperMethod, resourceId, body, (b) => {
            const quantity = Number(b.quantity) || 0;
            const price = Number(b.price) || 0;
            return {
                ...b,
                product: resolveRef(mockProducts, b.product, 'منتج'),
                supplier: resolveRef(mockSuppliers, b.supplier, 'مورد'),
                quantity,
                price,
                total: quantity * price,
                date: b.date || new Date().toISOString(),
            };
        });
    }

    if (resource === 'sales') {
        return handleCrud(mockSales, (next) => { mockSales = next; }, upperMethod, resourceId, body, (b) => {
            const quantity = Number(b.quantity) || 0;
            const price = Number(b.price) || 0;
            const total = b.total !== undefined ? Number(b.total) : quantity * price;
            const paid = Number(b.paid) || 0;
            return {
                ...b,
                product: resolveRef(mockProducts, b.product, 'منتج'),
                customer: resolveRef(mockCustomers, b.customer, 'زبون عادي'),
                quantity,
                price,
                total,
                paid,
                rest: Math.max(0, total - paid),
                date: b.date || new Date().toISOString(),
            };
        });
    }

    if (resource === 'treatments') {
        return handleCrud(mockTreatments, (next) => { mockTreatments = next; }, upperMethod, resourceId, body, (b) => {
            const quantity = Number(b.quantity) || 1;
            const price = Number(b.price) || 0;
            const total = b.total !== undefined ? Number(b.total) : quantity * price;
            const paid = Number(b.paid) || 0;
            return {
                ...b,
                customer: resolveRef(mockCustomers, b.customer, 'زبون عادي'),
                quantity,
                price,
                total,
                paid,
                rest: Math.max(0, total - paid),
                date: b.date || new Date().toISOString(),
            };
        });
    }

    if (resource === 'customers') {
        if (subResource === 'payment' && resourceId) {
            mockCustomers = mockCustomers.map((c) => {
                if (c._id !== resourceId) return c;
                const payments = [...(c.payments || [])];
                if (upperMethod === 'POST') {
                    payments.push({ _id: `demo-pay-${Date.now()}`, ...(body || {}) });
                } else if (upperMethod === 'PUT' && subId) {
                    const idx = payments.findIndex((p) => p._id === subId);
                    if (idx >= 0) payments[idx] = { ...payments[idx], ...(body || {}) };
                } else if (upperMethod === 'DELETE' && subId) {
                    return { ...c, payments: payments.filter((p) => p._id !== subId) };
                }
                return { ...c, payments };
            });
            return { success: true };
        }
        return handleCrud(mockCustomers, (next) => { mockCustomers = next; }, upperMethod, resourceId, body, (b, ex) => ({
            totalSales: ex?.totalSales ?? 0,
            totalTreatments: ex?.totalTreatments ?? 0,
            totalPaid: ex?.totalPaid ?? 0,
            totalRest: ex?.totalRest ?? 0,
            payments: ex?.payments ?? [],
            ...b,
        }));
    }

    if (resource === 'suppliers') {
        if (subResource === 'payment' && resourceId) {
            mockSuppliers = mockSuppliers.map((s) => {
                if (s._id !== resourceId) return s;
                const payments = [...(s.payments || [])];
                if (upperMethod === 'POST') {
                    payments.push({ _id: `demo-pay-${Date.now()}`, ...(body || {}) });
                } else if (upperMethod === 'PUT' && subId) {
                    const idx = payments.findIndex((p) => p._id === subId);
                    if (idx >= 0) payments[idx] = { ...payments[idx], ...(body || {}) };
                } else if (upperMethod === 'DELETE' && subId) {
                    return { ...s, payments: payments.filter((p) => p._id !== subId) };
                }
                return { ...s, payments };
            });
            return { success: true };
        }
        return handleCrud(mockSuppliers, (next) => { mockSuppliers = next; }, upperMethod, resourceId, body, (b, ex) => ({
            totalPurchases: ex?.totalPurchases ?? 0,
            totalPaid: ex?.totalPaid ?? 0,
            totalRest: ex?.totalRest ?? 0,
            payments: ex?.payments ?? [],
            ...b,
        }));
    }

    if (resource === 'appointments') {
        return handleCrud(mockAppointments, (next) => { mockAppointments = next; }, upperMethod, resourceId, body, (b) => ({
            ...b,
            customer: resolveRef(mockCustomers, b.customer, 'زبون'),
            status: b.status || 'Scheduled',
        }));
    }

    if (resource === 'consumed-products') {
        return handleCrud(mockConsumedProducts, (next) => { mockConsumedProducts = next; }, upperMethod, resourceId, body, (b) => ({
            ...b,
            product: resolveRef(mockProducts, b.product, 'منتج'),
            date: b.date || new Date().toISOString(),
        }));
    }

    if (resource === 'opening-stocks') {
        return handleCrud(mockOpeningStocks, (next) => { mockOpeningStocks = next; }, upperMethod, resourceId, body, (b) => ({
            ...b,
            product: resolveRef(mockProducts, b.product, 'منتج'),
            date: b.date || new Date().toISOString(),
        }));
    }

    if (upperMethod === 'GET') {
        return [];
    }

    return { _id: `demo-${Date.now()}`, ...(body || {}), success: true };
}
