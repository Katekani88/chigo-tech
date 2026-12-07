'use strict';
const crypto = require('crypto');

/*
 * PayFast integration (https://developers.payfast.co.za/docs#step_1_form_fields)
 * Defaults are PayFast's public SANDBOX credentials. For live payments set
 * PAYFAST_MODE=live and your own PAYFAST_MERCHANT_ID / PAYFAST_MERCHANT_KEY / PAYFAST_PASSPHRASE.
 */
const mode = () => (process.env.PAYFAST_MODE === 'live' ? 'live' : 'sandbox');
const cfg = () => {
  const sandbox = mode() === 'sandbox';
  return {
    sandbox,
    merchantId: process.env.PAYFAST_MERCHANT_ID || (sandbox ? '10000100' : ''),
    merchantKey: process.env.PAYFAST_MERCHANT_KEY || (sandbox ? '46f0cd694581a' : ''),
    passphrase: process.env.PAYFAST_PASSPHRASE || '',
    host: sandbox ? 'sandbox.payfast.co.za' : 'www.payfast.co.za',
  };
};

// Matches PHP's urlencode(), which PayFast uses: uppercase hex, spaces as "+", and !'()*~ also encoded.
const enc = (v) => encodeURIComponent(String(v).trim())
  .replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
  .replace(/%20/g, '+');

function signature(data, passphrase) {
  let str = Object.keys(data)
    .filter((k) => k !== 'signature' && data[k] !== '' && data[k] !== undefined && data[k] !== null)
    .map((k) => `${k}=${enc(data[k])}`)
    .join('&');
  if (passphrase) str += `&passphrase=${enc(passphrase)}`;
  return crypto.createHash('md5').update(str).digest('hex');
}

function buildForm(order, baseUrl) {
  const c = cfg();
  if (!c.merchantId || !c.merchantKey) throw new Error('PayFast merchant credentials are not configured');
  const [first, ...rest] = String(order.name || '').split(' ');
  // Order matters: PayFast signs fields in the order they are posted.
  const data = {
    merchant_id: c.merchantId,
    merchant_key: c.merchantKey,
    return_url: `${baseUrl}/payfast/return?ref=${order.ref}&t=${order.token}`,
    cancel_url: `${baseUrl}/payfast/cancel?ref=${order.ref}&t=${order.token}`,
    notify_url: `${baseUrl}/payfast/itn`,
    name_first: first || '',
    name_last: rest.join(' '),
    email_address: order.email,
    m_payment_id: order.ref,
    amount: (order.total_cents / 100).toFixed(2),
    item_name: `CHIGO TECH order ${order.ref}`.slice(0, 100),
  };
  data.signature = signature(data, c.passphrase);
  return { action: `https://${c.host}/eng/process`, fields: data };
}

async function verifyItn(body, remoteIp, order) {
  const c = cfg();
  const problems = [];
  // 1. signature
  const { signature: sig, ...rest } = body;
  const expected = signature(rest, c.passphrase);
  if (sig !== expected) problems.push('signature mismatch');
  // 2. amount matches
  if (order && Math.abs(parseFloat(body.amount_gross) - order.total_cents / 100) > 0.01) problems.push('amount mismatch');
  // 3. server confirmation with PayFast
  try {
    const params = Object.keys(rest).map((k) => `${k}=${enc(rest[k])}`).join('&');
    const r = await fetch(`https://${c.host}/eng/query/validate`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params,
    });
    const txt = (await r.text()).trim();
    if (txt !== 'VALID') problems.push('PayFast server validation failed');
  } catch (e) {
    problems.push('could not reach PayFast to validate: ' + e.message);
  }
  return problems;
}

module.exports = { buildForm, verifyItn, signature, cfg, mode };
