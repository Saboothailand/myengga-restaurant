import { invoiceRequestSummary } from '../../commerce-reuse/d1/checkout-invoice.mjs';
import { HttpError, readJson } from './validation.mjs';

const action = 'web_tax_invoice_confirmed';
const roles = ['owner', 'admin', 'superadmin'];
export const canConfirmInvoice = (company, site, user) =>
  roles.includes(company.role) && (!site.web_team_role || roles.includes(site.web_team_role)) &&
  Boolean(user?.actions?.includes('update') && (user.central_sub || user.sub));

const requestFlag = `COALESCE(json_extract(p.tax_invoice_address,'$.requested')=1
  OR NULLIF(json_extract(p.tax_invoice_address,'$.companyName'),'') IS NOT NULL,0)`;
export const eligibleInvoiceOrder = `o.payment_status IN ('paid','confirmed') AND o.status NOT IN ('draft','cancelled','canceled','refunded')`;
export const printedInvoice = `EXISTS(SELECT 1 FROM m31_shop_vat_invoices v
  WHERE v.company_id=o.company_id AND v.site_id=o.site_id AND v.order_id=o.id AND v.status='printed')`;
export const confirmedInvoice = `EXISTS(SELECT 1 FROM m31_order_audit_events a
  WHERE a.company_id=o.company_id AND a.site_id=o.site_id AND a.order_id=o.id AND a.action='${action}')`;

export const savedInvoiceDocument = `EXISTS (SELECT 1 FROM m31_shop_confirmed_tax_invoice_documents d
  WHERE d.company_id=o.company_id AND d.site_id=o.site_id AND d.order_id=o.id)`;

// Order read models use these columns with the same tenant-scoped order and private aliases.
export const orderInvoiceColumns = `
  ${requestFlag} AS tax_invoice_requested,
  COALESCE(json_extract(p.tax_invoice_address,'$.includeInParcel')=1,0) AS tax_invoice_include_in_parcel,
  (${printedInvoice} OR ${confirmedInvoice}) AS tax_invoice_issued,
  (${requestFlag} AND o.status NOT IN ('cancelled','canceled','refunded') AND o.payment_status<>'refunded') AS tax_invoice_active_request`;
export const orderInvoiceJoin = 'LEFT JOIN m31_shop_order_private p ON p.company_id=o.company_id AND p.order_id=o.id';

export const privateRevision = async value => {
  const bytes = new TextEncoder().encode(value);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
};

export async function invoiceConfirmationState(db, company, site, user, order, raw, invoices) {
  const registered = invoices.find(invoice => invoice.status === 'printed');
  if (registered) return {
    issued: true, source: 'registered', invoiceNumber: registered.invoice_no,
    recordedAt: registered.printed_at || registered.issued_at,
  };

  const audit = await db.prepare(`
    SELECT json_extract(payload,'$.invoiceNumber') AS invoiceNumber,created_at AS recordedAt
    FROM m31_order_audit_events WHERE company_id=? AND site_id=? AND order_id=? AND action=?
    ORDER BY created_at DESC,id DESC LIMIT 1
  `).bind(company.id, site.site_id, order.id, action).first();
  if (audit) return { issued: true, source: 'manual', ...audit };

  const allowed = canConfirmInvoice(company, site, user) && invoiceRequestSummary(raw).requested &&
    ['paid', 'confirmed'].includes(order.payment_status) &&
    !['draft', 'cancelled', 'canceled', 'refunded'].includes(order.status);
  return { issued: false, canConfirm: allowed, revision: allowed ? await privateRevision(raw) : null };
}

export async function confirmOrderInvoice(request, env, company, site, user) {
  if (!canConfirmInvoice(company, site, user)) throw new HttpError('Order update access is required.',403);
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin ||
      !['same-origin','none',null].includes(request.headers.get('sec-fetch-site'))) {
    throw new HttpError('Same-origin request required.',403);
  }
  const id = url.searchParams.get('detail');
  if (!/^[-a-zA-Z0-9_]{1,100}$/.test(id || '') || url.searchParams.getAll('detail').length !== 1 ||
      url.searchParams.getAll('invoice-confirm').length !== 1) throw new HttpError('Invalid order ID.',400);
  const form = await readJson(request,2048);
  const invoiceNumber = typeof form?.invoiceNumber === 'string' ? form.invoiceNumber.trim() : '';
  if (!form || Object.keys(form).some(key => !['invoiceNumber','revision'].includes(key)) ||
      !invoiceNumber || invoiceNumber.length > 100 || /[\x00-\x1f\x7f]/.test(invoiceNumber) ||
      typeof form.revision !== 'string' || !/^[a-f0-9]{64}$/.test(form.revision)) {
    throw new HttpError('Enter the issued invoice number.',400);
  }
  const db = env.SITE_DB;
  const current = await db.prepare(`
    SELECT p.tax_invoice_address, ${eligibleInvoiceOrder} AS eligible, ${requestFlag} AS requested
    FROM m31_shop_orders o ${orderInvoiceJoin}
    WHERE o.company_id=? AND o.site_id=? AND o.id=?
  `).bind(company.id,site.site_id,id).first();
  if (!current) throw new HttpError('Order not found.',404);
  if (!current.eligible || !current.requested || await privateRevision(current.tax_invoice_address) !== form.revision) {
    throw new HttpError('Order or invoice request changed. Reopen the order and review it.',409);
  }

  const recordedAt = new Date().toISOString();
  const result = await db.prepare(`
    INSERT INTO m31_order_audit_events(id,company_id,site_id,order_id,action,actor_user_id,payload,created_at)
    SELECT ?,o.company_id,o.site_id,o.id,?,?,?,?
    FROM m31_shop_orders o ${orderInvoiceJoin}
    WHERE o.company_id=? AND o.site_id=? AND o.id=? AND p.tax_invoice_address IS ?
      AND ${eligibleInvoiceOrder} AND NOT ${printedInvoice} AND NOT ${confirmedInvoice}
      AND NOT EXISTS (SELECT 1 FROM m31_shop_confirmed_tax_invoice_documents d
        WHERE d.company_id=o.company_id AND d.site_id=o.site_id AND d.order_id=o.id AND d.invoice_number<>?)
  `).bind(crypto.randomUUID(),action,user.central_sub||user.sub,JSON.stringify({invoiceNumber}),recordedAt,
    company.id,site.site_id,id,current.tax_invoice_address,invoiceNumber).run();
  if (!result.meta?.changes) throw new HttpError('Invoice already confirmed or order changed. Reopen the order.',409);
  return Response.json({ issued:true, invoiceNumber, recordedAt },{ headers:{'Cache-Control':'private, no-store'} });
}
