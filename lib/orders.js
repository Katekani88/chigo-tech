'use strict';
const { q } = require('../db');

/* Mark an order paid and deduct stock exactly once. Safe to call repeatedly (PayFast may retry the ITN). */
function markPaid(orderId, pfPaymentId = '') {
  return q.tx(() => {
    const o = q.get('SELECT * FROM orders WHERE id = ?', orderId);
    if (!o) return null;
    if (!o.stock_deducted) {
      for (const it of q.all('SELECT * FROM order_items WHERE order_id = ?', orderId)) {
        if (it.product_id) q.run('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?', it.qty, it.product_id);
      }
    }
    q.run(`UPDATE orders SET payment_status='paid', stock_deducted=1, pf_payment_id=COALESCE(NULLIF(?,''),pf_payment_id),
           status=CASE WHEN status='pending' THEN 'processing' ELSE status END WHERE id=?`, pfPaymentId, orderId);
    return q.get('SELECT * FROM orders WHERE id = ?', orderId);
  });
}

/* Cancel an order; restore stock if it had been deducted. */
function cancelOrder(orderId) {
  return q.tx(() => {
    const o = q.get('SELECT * FROM orders WHERE id = ?', orderId);
    if (!o) return;
    if (o.stock_deducted) {
      for (const it of q.all('SELECT * FROM order_items WHERE order_id = ?', orderId)) {
        if (it.product_id) q.run('UPDATE products SET stock = stock + ? WHERE id = ?', it.qty, it.product_id);
      }
    }
    q.run("UPDATE orders SET status='cancelled', stock_deducted=0 WHERE id=?", orderId);
  });
}

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

module.exports = { markPaid, cancelOrder, STATUSES };
