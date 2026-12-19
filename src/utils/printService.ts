function openPrintWindow(html: string): void {
  const win = window.open('', '_blank', 'width=380,height=650');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function printKitchenTicket(order: any): void {
  if (!order) return;
  const items: any[] = (order.items || []).filter(
    (i: any) => !i.isRemoved && !i.isComponent && i.sendToKitchen !== false
  );
  if (items.length === 0) return;

  const rows = items
    .map(
      (item) => `
        <tr>
          <td style="width:32px;text-align:center;font-weight:700;">${item.quantity}x</td>
          <td>
            <div style="font-weight:700;">${item.name}</div>
            ${item.note ? `<div style="font-size:11px;color:#555;">Note: ${item.note}</div>` : ''}
          </td>
        </tr>`
    )
    .join('');

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Kitchen Ticket - ${order.orderNo || order.order_no || ''}</title>
        <style>
          body { font-family: monospace, Arial, sans-serif; margin: 0; padding: 10px; width: 72mm; color: #111; }
          .center { text-align: center; }
          .title { font-size: 16px; font-weight: 800; margin-bottom: 4px; }
          .sub { font-size: 12px; margin-bottom: 8px; }
          .meta { font-size: 12px; margin-bottom: 8px; border-bottom: 1px dashed #333; padding-bottom: 6px; }
          .meta div { display: flex; justify-content: space-between; margin-bottom: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          td { padding: 4px 2px; vertical-align: top; border-bottom: 1px solid #eee; }
          .footer { margin-top: 10px; font-size: 11px; text-align: center; border-top: 1px dashed #333; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="center">
          <div class="title">KITCHEN ORDER</div>
          <div class="sub">${order.ticketNo || 'KITCHEN TICKET'}</div>
        </div>
        <div class="meta">
          <div><span><strong>Order:</strong></span><span>${order.orderNo || order.order_no || ''}</span></div>
          <div><span><strong>Type:</strong></span><span>${(order.orderType || order.order_type || 'dine_in').replace('_', ' ')}</span></div>
          ${order.tableName || order.table_name ? `<div><span><strong>Table:</strong></span><span>${order.tableName || order.table_name}</span></div>` : ''}
          ${order.customerName || order.customer_name ? `<div><span><strong>Customer:</strong></span><span>${order.customerName || order.customer_name}</span></div>` : ''}
          <div><span><strong>Time:</strong></span><span>${new Date().toLocaleString()}</span></div>
        </div>
        <table>
          <tbody>
            ${rows}
          </tbody>
        </table>
        ${order.note ? `<div style="margin-top:8px;font-size:12px;"><strong>Order Note:</strong> ${order.note}</div>` : ''}
        <div class="footer">Please prepare as per ticket.</div>
        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
    </html>
  `;

  openPrintWindow(html);
}

export function printOrderCounterReceipt(order: any): void {
  if (!order) return;

  const lines: any[] = (order.items || []).filter(
    (i: any) => !i.isRemoved && !i.isComponent
  );

  const money = (v: any) => {
    const amount = Number(v || 0) / 100;
    return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
  };

  const linesHtml = lines
    .map(
      (line) => `
        <tr>
          <td>${line.name}${line.sku ? ` <span style="font-size:10px;color:#555;">(${line.sku})</span>` : ''}${line.sendToKitchen === false ? ' <span style="font-size:10px;color:#0a7;">[Direct]</span>' : ''}</td>
          <td style="text-align:center;">${line.quantity}</td>
          <td style="text-align:right;">${money(line.total)}</td>
        </tr>`
    )
    .join('');

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Order Slip - ${order.orderNo || order.order_no || ''}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 10px; width: 80mm; color: #111; }
          .center { text-align: center; }
          .title { font-size: 16px; font-weight: 800; margin-bottom: 4px; }
          .meta { font-size: 12px; margin-bottom: 8px; border-bottom: 1px dashed #333; padding-bottom: 6px; }
          .meta div { display: flex; justify-content: space-between; margin-bottom: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          td { padding: 3px 2px; border-bottom: 1px solid #eee; vertical-align: top; }
          .totals { margin-top: 8px; font-size: 12px; border-top: 1px dashed #333; padding-top: 6px; }
          .totals div { display: flex; justify-content: space-between; margin-bottom: 3px; }
          .totals .grand { font-weight: 800; font-size: 14px; }
          .footer { margin-top: 10px; font-size: 11px; text-align: center; border-top: 1px dashed #333; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="center">
          <div class="title">ORDER SLIP</div>
        </div>
        <div class="meta">
          <div><span><strong>Order:</strong></span><span>${order.orderNo || order.order_no || ''}</span></div>
          <div><span><strong>Type:</strong></span><span>${(order.orderType || order.order_type || 'dine_in').replace('_', ' ')}</span></div>
          ${order.tableName || order.table_name ? `<div><span><strong>Table:</strong></span><span>${order.tableName || order.table_name}</span></div>` : ''}
          ${order.customerName || order.customer_name ? `<div><span><strong>Customer:</strong></span><span>${order.customerName || order.customer_name}</span></div>` : ''}
          <div><span><strong>Time:</strong></span><span>${order.createdAt ? new Date(order.createdAt).toLocaleString() : new Date().toLocaleString()}</span></div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="text-align:left;">Item</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${linesHtml || '<tr><td colspan="3">No items</td></tr>'}
          </tbody>
        </table>

        <div class="totals">
          <div><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
          <div><span>Discount</span><span>${money(order.discount)}</span></div>
          <div><span>Tax</span><span>${money(order.tax)}</span></div>
          <div class="grand"><span>Total</span><span>${money(order.total)}</span></div>
        </div>

        <div class="footer">Counter copy · All items included</div>
        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
    </html>
  `;

  openPrintWindow(html);
}

export function printCounterReceipt(sale: any, _options?: any): void {
  if (!sale) return;

  const lines: any[] = Array.isArray(sale.lines) ? sale.lines : [];
  const payments: any[] = Array.isArray(sale.payments) ? sale.payments : [];

  const money = (v: any) => {
    const amount = Number(v || 0) / 100;
    return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
  };

  const linesHtml = lines
    .map(
      (line) => `
        <tr>
          <td>${line.name}${line.sku ? ` <span style="font-size:10px;color:#555;">(${line.sku})</span>` : ''}</td>
          <td style="text-align:center;">${line.quantity}</td>
          <td style="text-align:right;">${money(line.total)}</td>
        </tr>`
    )
    .join('');

  const paymentsHtml = payments
    .map(
      (p) => `
        <tr>
          <td>${p.method}</td>
          <td style="text-align:right;">${money(p.amount)}</td>
        </tr>`
    )
    .join('');

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Receipt - ${sale.invoiceNo || ''}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 10px; width: 80mm; color: #111; }
          .center { text-align: center; }
          .title { font-size: 16px; font-weight: 800; margin-bottom: 4px; }
          .meta { font-size: 12px; margin-bottom: 8px; border-bottom: 1px dashed #333; padding-bottom: 6px; }
          .meta div { display: flex; justify-content: space-between; margin-bottom: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          td { padding: 3px 2px; border-bottom: 1px solid #eee; vertical-align: top; }
          .totals { margin-top: 8px; font-size: 12px; border-top: 1px dashed #333; padding-top: 6px; }
          .totals div { display: flex; justify-content: space-between; margin-bottom: 3px; }
          .totals .grand { font-weight: 800; font-size: 14px; }
          .footer { margin-top: 10px; font-size: 11px; text-align: center; border-top: 1px dashed #333; padding-top: 6px; }
        </style>
      </head>
      <body>
        <div class="center">
          <div class="title">${sale.companyName || 'Receipt'}</div>
        </div>
        <div class="meta">
          <div><span><strong>Invoice:</strong></span><span>${sale.invoiceNo || ''}</span></div>
          <div><span><strong>Date:</strong></span><span>${sale.createdAt ? new Date(sale.createdAt).toLocaleString() : new Date().toLocaleString()}</span></div>
          ${sale.customerName ? `<div><span><strong>Customer:</strong></span><span>${sale.customerName}</span></div>` : ''}
          ${sale.cashierName ? `<div><span><strong>Cashier:</strong></span><span>${sale.cashierName}</span></div>` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th style="text-align:left;">Item</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${linesHtml || '<tr><td colspan="3">No items</td></tr>'}
          </tbody>
        </table>

        ${paymentsHtml ? `
          <table style="margin-top:8px;">
            <thead>
              <tr><th style="text-align:left;">Payment</th><th style="text-align:right;">Amount</th></tr>
            </thead>
            <tbody>${paymentsHtml}</tbody>
          </table>
        ` : ''}

        <div class="totals">
          <div><span>Subtotal</span><span>${money(sale.subtotal)}</span></div>
          <div><span>Discount</span><span>${money(sale.discount)}</span></div>
          <div><span>Tax</span><span>${money(sale.tax)}</span></div>
          <div class="grand"><span>Total</span><span>${money(sale.total)}</span></div>
          <div><span>Paid</span><span>${money(sale.paid)}</span></div>
          <div><span>Due</span><span>${money(sale.due)}</span></div>
          ${sale.change ? `<div><span>Change</span><span>${money(sale.change)}</span></div>` : ''}
        </div>

        <div class="footer">Thank you for your visit!</div>
        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
    </html>
  `;

  openPrintWindow(html);
}