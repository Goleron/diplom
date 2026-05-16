"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.proxyGet = proxyGet;
exports.proxyPostPublic = proxyPostPublic;
exports.proxyPost = proxyPost;
exports.proxyPatch = proxyPatch;
exports.proxyDelete = proxyDelete;
const logicClient_js_1 = require("./lib/logicClient.js");
/** Прокси GET запроса в Logic */
function proxyGet(path, mapParams) {
    return async (req, res, next) => {
        try {
            const p = mapParams ? mapParams(req) : path;
            const q = new URLSearchParams(req.query).toString();
            const fullPath = q ? `${p}?${q}` : p;
            const { status, data } = await (0, logicClient_js_1.callLogic)('GET', fullPath, {
                userId: req.user?.id,
                userEmail: req.user?.email,
                userName: req.user?.fullName,
                userRoleId: req.user?.roleId,
                userRoleSlug: req.user?.roleSlug,
            });
            res.status(status).json(data);
        }
        catch (e) {
            console.error('[API] Logic request failed:', e instanceof Error ? e.message : e);
            next({ statusCode: 502, message: 'Logic service unavailable' });
        }
    };
}
/** Прокси POST без авторизации (login, register) */
function proxyPostPublic(path) {
    return async (req, res, next) => {
        try {
            const { status, data } = await (0, logicClient_js_1.callLogic)('POST', path, { body: req.body });
            res.status(status).json(data);
        }
        catch (e) {
            console.error('[API] Logic request failed:', e instanceof Error ? e.message : e);
            next({ statusCode: 502, message: 'Logic service unavailable' });
        }
    };
}
/** Прокси POST с передачей user */
function proxyPost(path, mapPath) {
    return async (req, res, next) => {
        try {
            const p = mapPath ? mapPath(req) : path;
            const { status, data } = await (0, logicClient_js_1.callLogic)('POST', p, {
                body: req.body,
                userId: req.user?.id,
                userEmail: req.user?.email,
                userName: req.user?.fullName,
                userRoleId: req.user?.roleId,
                userRoleSlug: req.user?.roleSlug,
            });
            res.status(status).json(data);
        }
        catch (e) {
            console.error('[API] Logic request failed:', e instanceof Error ? e.message : e);
            next({ statusCode: 502, message: 'Logic service unavailable' });
        }
    };
}
/** Прокси PATCH */
function proxyPatch(path, mapPath) {
    return async (req, res, next) => {
        try {
            const p = mapPath ? mapPath(req) : path;
            const { status, data } = await (0, logicClient_js_1.callLogic)('PATCH', p, {
                body: req.body,
                userId: req.user?.id,
                userEmail: req.user?.email,
                userName: req.user?.fullName,
                userRoleId: req.user?.roleId,
                userRoleSlug: req.user?.roleSlug,
            });
            res.status(status).json(data);
        }
        catch (e) {
            console.error('[API] Logic request failed:', e instanceof Error ? e.message : e);
            next({ statusCode: 502, message: 'Logic service unavailable' });
        }
    };
}
/** Прокси DELETE */
function proxyDelete(path, mapPath) {
    return async (req, res, next) => {
        try {
            const p = mapPath ? mapPath(req) : path;
            const { status, data } = await (0, logicClient_js_1.callLogic)('DELETE', p, {
                userId: req.user?.id,
                userEmail: req.user?.email,
                userName: req.user?.fullName,
                userRoleId: req.user?.roleId,
                userRoleSlug: req.user?.roleSlug,
            });
            if (status === 204)
                return res.status(204).send();
            res.status(status).json(data);
        }
        catch (e) {
            console.error('[API] Logic request failed:', e instanceof Error ? e.message : e);
            next({ statusCode: 502, message: 'Logic service unavailable' });
        }
    };
}
