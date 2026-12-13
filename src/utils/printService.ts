import { formatMoney } from './currency';
import { formatDateTime } from './datetime';
import type { Sale } from '../types/domain';

export function printKitchenTicket(order: any) {
  const win = window.open('', '_blank', 'width=400,height=600');
  if (!win) {
    alert("Please allow popups to print the kitchen ticket.");
    return;
  }
  
  const items = order.items.map((i: any) => `
    <tr>
      <td style="padding: 4px; font-weight: bold;">${i.quantity}x</td>
      <td style="padding: 4px;">${i.name}</td>
    </tr>
    ${i.modifiers && i.modifiers.length > 0 ? `<tr><td></td><td style="font-size: 12px; padding-left: 8px;">${i.modifiers.join(', ')}</td></tr>` : ''}
    ${i.note ? `<tr><td></td><td style="font-size: 12px; padding-left: 8px; font-style: italic;">Note: ${i.note}</td></tr>` : ''}
  `).join('');

  win.document.write(`
    <html>
      <head>
        <title>Kitchen Ticket - ${order.orderNo}</title>
        <style>
          body { font-family: monospace; padding: 20px; width: 300px; }
          h2 { text-align: center; margin: 0; }
          .meta { text-align: center; font-size: 12px; margin: 8px 0; }
          table { width: 100%; margin: 16px 0; border-top: 1px dashed black; border-bottom: 1px dashed black; }
          .footer { text-align: center; font-size: 11px; margin-top: 16px; }
        </style>
      </head>
      <body>
        <h2>KITCHEN TICKET</h2>
        <div class="meta">
          <strong>${order.orderNo}</strong><br/>
          ${order.orderType?.toUpperCase() || ''}<br/>
          ${order.tableName ? `Table: ${order.tableName}` : ''}<br/>
          ${order.customerName ? `Customer: ${order.customerName}` : ''}<br/>
          ${formatDateTime(order.createdAt || new Date().toISOString())}
        </div>
        <table>${items}</table>
        ${order.note ? `<p style="font-size: 12px;"><strong>Order Note:</strong> ${order.note}</p>` : ''}
        <div class="footer">Please prepare immediately</div>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
}

export function printCounterReceipt(sale: Sale) {
  const win = window.open('', '_blank', 'width=400,height=600');
  if (!win) {
    alert("Please allow popups to print the counter receipt.");
    return;
  }
  
  const items = sale.lines.map(i => `
    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
      <span>${i.quantity}x ${i.name}</span>
      <span>${formatMoney(i.total)}</span>
    </div>
  `).join('');

  win.document.write(`
    <html>
      <head><title>Counter Receipt</title></head>
      <body style="font-family: monospace; padding: 20px; width: 300px; margin: 0 auto;">
        <h2 style="text-align: center; margin: 0;">RECEIPT</h2>
        <p style="text-align: center; margin: 5px 0; font-size: 14px;">${sale.invoiceNo}</p>
        <p style="text-align: center; margin: 5px 0; font-size: 14px;">${sale.orderType?.replace('_', ' ').toUpperCase() || ''}</p>
        <hr style="border-top: 1px dashed black;" />
        
        <div style="margin-bottom: 10px;">
          <div>Customer: ${sale.customerName}</div>
          ${sale.customerPhone ? `<div>Phone: ${sale.customerPhone}</div>` : ''}
        </div>

        <hr style="border-top: 1px dashed black;" />
        
        ${items}
        
        <hr style="border-top: 1px dashed black;" />
        
        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 16px;">
          <span>Total</span>
          <span>${formatMoney(sale.total)}</span>
        </div>
        
        <hr style="border-top: 1px dashed black;" />
        <p style="text-align: center; margin-top: 20px;">Thank you!</p>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
}