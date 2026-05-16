"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboard = getDashboard;
const database_js_1 = require("../config/database.js");
/**
 * Сводка по аптеке: выручка, инкассации, баланс (деньги в аптеке), кол-во заказов и поставок.
 * Баланс = выручка − инкассации (упрощённо: сколько ещё не вывезено).
 */
async function getDashboard(pharmacyId) {
    const revenueResult = await database_js_1.pool.query(`SELECT COALESCE(SUM(total), 0)::numeric AS revenue
     FROM orders WHERE pharmacy_id = $1 AND status = 'completed'`, [pharmacyId]);
    const encResult = await database_js_1.pool.query(`SELECT COALESCE(SUM(amount), 0)::numeric AS total FROM encashments WHERE pharmacy_id = $1`, [pharmacyId]);
    const ordersCountResult = await database_js_1.pool.query(`SELECT COUNT(*)::int AS cnt FROM orders WHERE pharmacy_id = $1`, [pharmacyId]);
    const ordersPendingResult = await database_js_1.pool.query(`SELECT COUNT(*)::int AS cnt FROM orders WHERE pharmacy_id = $1 AND status = 'pending'`, [pharmacyId]);
    const deliveriesCountResult = await database_js_1.pool.query(`SELECT COUNT(*)::int AS cnt FROM deliveries WHERE pharmacy_id = $1`, [pharmacyId]);
    const deliveriesExpectedResult = await database_js_1.pool.query(`SELECT COUNT(*)::int AS cnt FROM deliveries WHERE pharmacy_id = $1 AND status = 'expected'`, [pharmacyId]);
    const revenue = String(revenueResult.rows[0]?.revenue ?? 0);
    const encashmentsTotal = String(encResult.rows[0]?.total ?? 0);
    const balance = (Number(revenue) - Number(encashmentsTotal)).toFixed(2);
    return {
        pharmacy_id: pharmacyId,
        revenue,
        encashments_total: encashmentsTotal,
        balance,
        orders_count: Number(ordersCountResult.rows[0]?.cnt ?? 0),
        orders_pending_count: Number(ordersPendingResult.rows[0]?.cnt ?? 0),
        deliveries_count: Number(deliveriesCountResult.rows[0]?.cnt ?? 0),
        deliveries_expected_count: Number(deliveriesExpectedResult.rows[0]?.cnt ?? 0),
    };
}
