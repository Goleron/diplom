"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.callLogic = callLogic;
const index_js_1 = require("../config/index.js");
async function callLogic(method, path, options) {
    const url = `${index_js_1.config.logicServiceUrl}/internal${path}`;
    if (!index_js_1.config.logicServiceUrl.startsWith('http')) {
        throw new Error('LOGIC_SERVICE_URL must be http:// or https://');
    }
    const headers = {
        'Content-Type': 'application/json',
        'X-Internal-Api-Key': index_js_1.config.internalApiKey,
        ...options?.headers,
    };
    if (options?.userId) {
        headers['X-User-Id'] = String(options.userId);
        headers['X-User-Email'] = Buffer.from((options.userEmail ?? ''), 'utf8').toString('base64');
        headers['X-User-Name'] = Buffer.from((options.userName ?? ''), 'utf8').toString('base64');
        headers['X-User-Role-Id'] = String(options.userRoleId ?? 0);
        headers['X-User-Role-Slug'] = options.userRoleSlug ?? '';
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const init = {
        method,
        headers,
        signal: controller.signal,
    };
    if (options?.body && method !== 'GET') {
        init.body = JSON.stringify(options.body);
    }
    let res;
    try {
        res = await fetch(url, init);
    }
    catch (err) {
        clearTimeout(timeoutId);
        console.error('[API] Logic fetch failed:', url, err instanceof Error ? err.message : err);
        throw err;
    }
    clearTimeout(timeoutId);
    const text = await res.text();
    let data;
    try {
        data = text ? JSON.parse(text) : {};
    }
    catch {
        data = { error: text || res.statusText };
    }
    if (res.status >= 400) {
        const d = data != null && typeof data === 'object' && !Array.isArray(data)
            ? data
            : {};
        if (typeof d.error !== 'string' || !d.error.trim()) {
            const fallback = typeof d.message === 'string' && d.message.trim()
                ? String(d.message)
                : text?.trim()?.slice(0, 300) || res.statusText || 'Ошибка сервиса';
            data = { ...d, error: fallback };
        }
    }
    return { status: res.status, data };
}
