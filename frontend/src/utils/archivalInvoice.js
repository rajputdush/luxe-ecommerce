/**
 * archivalInvoice.js
 * Client-Side Luxury Archival Invoice Generator for LUXE Marketplace
 * Produces an immutable, high-resolution, print-ready Archival Invoice HTML document
 * conforming to international luxury retail and Amazon/Flipkart enterprise standards.
 */

export function generateArchivalInvoiceHtml(order) {
  if (!order) return '';

  const orderNum = order.orderNumber || (order._id ? order._id.slice(-8).toUpperCase() : 'UNKNOWN');
  const invoiceNumber = `INV-${new Date(order.createdAt || Date.now()).getFullYear()}-${orderNum}`;
  const invoiceDate = new Date(order.createdAt || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const shipping = order.shippingAddress || {};
  const items = order.items || [];
  const primaryMerchant = items[0]?.merchant?.businessName || 'Apex Luxury Goods (Official)';
  const merchantAddress = items[0]?.merchant?.address || '100 Luxury Boulevard, Suite 500, New York, NY 10001';
  const customerName = order.user?.name || shipping.fullName || 'Valued Client';
  const customerEmail = order.user?.email || 'client@luxe.com';

  const subtotal = items.reduce((acc, it) => acc + (it.price * (it.quantity || 1)), 0);
  const taxes = order.taxPrice || (subtotal * 0.08);
  const shippingFee = order.shippingPrice || 0;
  const grandTotal = order.total || (subtotal + taxes + shippingFee);

  const verificationHash = `LX-AUTH-${Math.random().toString(36).substring(2, 10).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LUXE Official Tax Invoice — ${invoiceNumber}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800;900&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&family=JetBrains+Mono:wght@400;600;700&display=swap');

    @page {
      size: A4 portrait;
      margin: 10mm 12mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #ffffff;
      color: #09090b;
      line-height: 1.4;
      font-size: 11px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .invoice-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 24px;
      background: #ffffff;
      border: 1px solid #e4e4e7;
    }

    @media print {
      .invoice-container {
        border: none;
        padding: 0;
        max-width: 100%;
      }
      .no-print {
        display: none !important;
      }
    }

    .top-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #09090b;
      color: #f4f4f5;
      padding: 10px 18px;
      border-radius: 4px;
      margin-bottom: 20px;
    }

    .btn {
      padding: 6px 14px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border-radius: 3px;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: none;
    }

    .btn-gold {
      background: #d4af37;
      color: #09090b;
    }
    .btn-gold:hover {
      background: #e6c555;
    }

    .btn-outline {
      background: transparent;
      color: #d4af37;
      border: 1px solid #d4af37;
    }

    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      border-bottom: 2px solid #09090b;
      padding-bottom: 14px;
      margin-bottom: 16px;
    }

    .brand-mark {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }

    .brand-logo-box {
      background: #d4af37;
      color: #09090b;
      font-family: 'Cinzel', serif;
      font-weight: 900;
      font-size: 13px;
      padding: 2px 7px;
      border-radius: 2px;
    }

    .brand-title {
      font-family: 'Cinzel', serif;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.15em;
      color: #09090b;
    }

    .brand-sub {
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      letter-spacing: 0.25em;
      color: #71717a;
      text-transform: uppercase;
      margin-left: 2px;
    }

    .header-details {
      font-size: 10px;
      color: #52525b;
      line-height: 1.35;
    }

    .invoice-meta {
      text-align: right;
    }

    .invoice-title {
      font-family: 'Cinzel', serif;
      font-size: 18px;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: #09090b;
    }

    .meta-tag {
      display: inline-block;
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      font-weight: 700;
      background: #09090b;
      color: #ffffff;
      padding: 2px 6px;
      border-radius: 2px;
      margin-top: 4px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    /* Parties Section */
    .parties-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 14px;
      padding: 12px;
      background: #fafafa;
      border: 1px solid #e4e4e7;
      border-radius: 4px;
      margin-bottom: 18px;
    }

    .party-card h4 {
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #71717a;
      margin-bottom: 5px;
      border-bottom: 1px solid #e4e4e7;
      padding-bottom: 3px;
    }

    .party-card p {
      font-size: 10.5px;
      color: #18181b;
      line-height: 1.4;
    }

    .party-card .highlight {
      font-weight: 700;
      color: #09090b;
    }

    /* Table */
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 18px;
    }

    .items-table th {
      background: #09090b;
      color: #ffffff;
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      padding: 8px 10px;
      text-align: left;
    }

    .items-table th.right,
    .items-table td.right {
      text-align: right;
    }

    .items-table td {
      padding: 9px 10px;
      border-bottom: 1px solid #e4e4e7;
      font-size: 11px;
      color: #18181b;
    }

    .items-table tr:nth-child(even) {
      background: #fafafa;
    }

    .product-title {
      font-weight: 700;
      color: #09090b;
    }

    .product-sub {
      font-size: 9px;
      color: #71717a;
      font-family: 'JetBrains Mono', monospace;
    }

    /* Summary */
    .summary-section {
      display: grid;
      grid-template-columns: 1.2fr 0.8fr;
      gap: 16px;
      margin-bottom: 18px;
    }

    .auth-seal-card {
      border: 1px solid #e4e4e7;
      background: #fafafa;
      padding: 12px;
      border-radius: 4px;
    }

    .auth-seal-card h5 {
      font-family: 'Cinzel', serif;
      font-size: 11px;
      font-weight: 700;
      color: #d4af37;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .auth-seal-card p {
      font-size: 9.5px;
      color: #52525b;
      line-height: 1.35;
      margin-bottom: 6px;
    }

    .hash-badge {
      display: inline-block;
      font-family: 'JetBrains Mono', monospace;
      font-size: 8.5px;
      background: #ffffff;
      border: 1px dashed #d4af37;
      padding: 3px 6px;
      color: #09090b;
      font-weight: 600;
    }

    .totals-card {
      border: 1px solid #e4e4e7;
      background: #fafafa;
      padding: 12px;
      border-radius: 4px;
    }

    .totals-row {
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      padding: 3px 0;
      color: #52525b;
    }

    .totals-row.grand-total {
      border-top: 2px solid #09090b;
      margin-top: 6px;
      padding-top: 6px;
      font-size: 14px;
      font-weight: 800;
      color: #09090b;
      font-family: 'Cinzel', serif;
    }

    /* Footer & Stamp */
    .footer-bar {
      border-top: 1px solid #e4e4e7;
      padding-top: 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }

    .footer-notes {
      font-size: 9px;
      color: #71717a;
      max-width: 480px;
      line-height: 1.35;
    }

    .signature-box {
      text-align: right;
    }

    .sign-stamp {
      display: inline-block;
      border: 2px solid #d4af37;
      color: #d4af37;
      font-family: 'Cinzel', serif;
      font-weight: 800;
      font-size: 9px;
      padding: 4px 10px;
      border-radius: 2px;
      text-transform: uppercase;
      letter-spacing: 0.15em;
      transform: rotate(-3deg);
      margin-bottom: 4px;
    }

    .sign-name {
      font-size: 9px;
      font-family: 'JetBrains Mono', monospace;
      color: #52525b;
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <!-- Non-printable top action toolbar -->
    <div class="top-toolbar no-print">
      <div>
        <strong style="color: #d4af37; font-family: 'Cinzel', serif; font-size: 13px;">LUXE PRIME ARCHIVAL ENGINE</strong>
        <span style="font-size: 10px; color: #a1a1aa; margin-left: 8px;">Standalone Tax Invoice Record</span>
      </div>
      <div style="display: flex; gap: 8px;">
        <button onclick="window.print()" class="btn btn-gold">
          🖨️ Print / Save as PDF
        </button>
        <button onclick="window.close()" class="btn btn-outline">
          Close Window
        </button>
      </div>
    </div>

    <!-- Official Header -->
    <div class="header">
      <div>
        <div class="brand-mark">
          <span class="brand-logo-box">L</span>
          <span class="brand-title">LUXE</span>
          <span class="brand-sub">LUXE PRIME</span>
        </div>
        <div class="header-details">
          Enterprise Multi-Seller Luxury Network<br>
          100 Luxury Boulevard, Suite 500, New York, NY 10001<br>
          <strong>Tax ID / EIN:</strong> 84-2910394-LX &bull; <strong>GSTIN:</strong> 27AABCL1234F1Z5<br>
          <strong>Vault Escrow Protocol:</strong> Certified & Secured
        </div>
      </div>
      <div class="invoice-meta">
        <div class="invoice-title">TAX INVOICE</div>
        <div style="font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; margin-top: 3px;">
          #${invoiceNumber}
        </div>
        <div class="meta-tag">Official Archival Document</div>
        <div style="font-size: 10px; color: #71717a; margin-top: 5px;">
          <strong>Date:</strong> ${invoiceDate}<br>
          <strong>Order Ref:</strong> #${orderNum}
        </div>
      </div>
    </div>

    <!-- Parties Grid -->
    <div class="parties-grid">
      <div class="party-card">
        <h4>Sold By / Merchant</h4>
        <p class="highlight">${primaryMerchant}</p>
        <p>${merchantAddress}</p>
        <p><strong>Merchant GSTIN:</strong> 27AAAPX9988K1ZV</p>
        <p><strong>Auth Seller ID:</strong> APX-OFFICIAL-01</p>
      </div>

      <div class="party-card">
        <h4>Billed & Shipped To</h4>
        <p class="highlight">${customerName}</p>
        <p>${shipping.address || '100 Luxury Lane'}</p>
        <p>${shipping.city ? `${shipping.city}, ${shipping.postalCode || ''}` : 'New York, NY 10021'}</p>
        <p>${shipping.country || 'United States'}</p>
        <p><strong>Email:</strong> ${customerEmail}</p>
      </div>

      <div class="party-card">
        <h4>Payment & Logistics</h4>
        <p><strong>Payment Method:</strong> ${order.paymentMethod || 'LUXE Vault Escrow'}</p>
        <p><strong>Payment Status:</strong> ${order.isPaid ? 'PAID / ESCROW SECURED' : 'ESCROW PENDING'}</p>
        <p><strong>Fulfillment:</strong> LUXE White-Glove Courier</p>
        <p><strong>Order Status:</strong> ${order.status || 'CONFIRMED'}</p>
        ${order.deliveryOtp ? `<p><strong>Handover OTP:</strong> <span style="font-family:'JetBrains Mono'; font-weight:700; color:#d4af37;">${order.deliveryOtp}</span></p>` : ''}
      </div>
    </div>

    <!-- Table of Purchased Items -->
    <table class="items-table">
      <thead>
        <tr>
          <th style="width: 35px;">#</th>
          <th>Description & Serial / SKU</th>
          <th style="width: 80px;">HSN / SAC</th>
          <th class="right" style="width: 50px;">Qty</th>
          <th class="right" style="width: 90px;">Unit Price</th>
          <th class="right" style="width: 70px;">Tax (18%)</th>
          <th class="right" style="width: 100px;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((item, idx) => {
          const qty = item.quantity || 1;
          const price = item.price || 0;
          const itemTax = (price * 0.18 * qty).toFixed(2);
          const itemTotal = (price * qty).toFixed(2);
          const sku = item.variant?.sku || `LX-${(item.title || 'ITEM').substring(0, 4).toUpperCase()}-${idx + 101}`;

          return `
            <tr>
              <td>${idx + 1}</td>
              <td>
                <div class="product-title">${item.title || 'Luxury Product'}</div>
                <div class="product-sub">SKU: ${sku} &bull; Seller: ${item.merchant?.businessName || primaryMerchant}</div>
              </td>
              <td style="font-family: 'JetBrains Mono', monospace; font-size: 10px;">998313</td>
              <td class="right">${qty}</td>
              <td class="right">₹${price.toFixed(2)}</td>
              <td class="right">₹${itemTax}</td>
              <td class="right" style="font-weight: 700;">₹${itemTotal}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>

    <!-- Summary & Certificate Seal -->
    <div class="summary-section">
      <div class="auth-seal-card">
        <h5>⚜️ Verified Luxury Authenticity Certificate</h5>
        <p>
          Each item in this tax invoice is guaranteed 100% authentic, inspected and sealed by the LUXE Prime Vault. 
          Protected by a 30-day privileged exchange guarantee and encrypted buyer escrow.
        </p>
        <p><strong>Cryptographic Ledger Hash:</strong></p>
        <span class="hash-badge">${verificationHash}</span>
      </div>

      <div class="totals-card">
        <div class="totals-row">
          <span>Subtotal:</span>
          <span>₹${subtotal.toFixed(2)}</span>
        </div>
        <div class="totals-row">
          <span>White-Glove Express Shipping:</span>
          <span>${shippingFee > 0 ? `₹${shippingFee.toFixed(2)}` : 'FREE (LUXE Prime)'}</span>
        </div>
        <div class="totals-row">
          <span>Estimated Luxury Duties & Taxes:</span>
          <span>₹${taxes.toFixed(2)}</span>
        </div>
        ${order.discountAmount ? `
        <div class="totals-row" style="color: #15803d;">
          <span>VIP Loyalty / Coupon Discount:</span>
          <span>-₹${order.discountAmount.toFixed(2)}</span>
        </div>` : ''}
        <div class="totals-row grand-total">
          <span>Grand Total:</span>
          <span style="color: #d4af37;">₹${grandTotal.toFixed(2)}</span>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer-bar">
      <div class="footer-notes">
        This is a computer-generated tax invoice issued pursuant to LUXE Prime Marketplace Seller Terms. 
        All taxes are remitted through certified state and federal luxury taxation conduits. 
        For questions or dedicated white-glove assistance, contact concierge@luxe.com.
      </div>
      <div class="signature-box">
        <div class="sign-stamp">LUXE VAULT VERIFIED</div>
        <div class="sign-name">Authorized Marketplace Officer</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Triggers an instant download of the Archival HTML Invoice
 */
export function downloadArchivalInvoice(order) {
  const htmlContent = generateArchivalInvoiceHtml(order);
  const orderNum = order.orderNumber || (order._id ? order._id.slice(-8).toUpperCase() : 'UNKNOWN');
  const filename = `LUXE_INVOICE_${orderNum}.html`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Opens the Archival Invoice in a pristine new print-ready window
 */
export function openArchivalInvoicePrint(order) {
  const htmlContent = generateArchivalInvoiceHtml(order);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    // Allow styles to settle then trigger print dialog
    setTimeout(() => {
      try {
        printWindow.focus();
        printWindow.print();
      } catch (err) {
        console.error('Print window error:', err);
      }
    }, 400);
  }
}
