import nodemailer from 'nodemailer';

let etherealTransporter = null;

async function getTransporter() {
  // If user configured real SMTP in .env
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const isSecure = process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465';
    return {
      transporter: nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: isSecure,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      }),
      isLiveSMTP: true,
    };
  }

  // Otherwise, use cached or create new Ethereal test transporter for live HTML preview
  if (!etherealTransporter) {
    const testAccount = await nodemailer.createTestAccount();
    etherealTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  return {
    transporter: etherealTransporter,
    isLiveSMTP: false,
  };
}

export async function sendInvoiceEmail({ order, recipientEmail, includeCertificate = true }) {
  const invoiceNumber = `INV-${new Date(order.createdAt).getFullYear()}-${order.orderNumber}`;
  const invoiceDate = new Date(order.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const shipping = order.shippingAddress || {};
  const items = order.items || [];
  const primaryMerchant = items[0]?.merchant?.businessName || 'LUXE Marketplace Official';

  const itemsHtml = items
    .map(
      (item) => `
      <tr style="border-bottom: 1px solid #27272a;">
        <td style="padding: 12px 8px; font-size: 13px; color: #f4f4f5;">
          <strong>${item.name}</strong>
          ${item.variant?.title ? `<br/><span style="font-size: 11px; color: #a1a1aa;">Variant: ${item.variant.title}</span>` : ''}
        </td>
        <td style="padding: 12px 8px; font-size: 13px; color: #d4d4d8; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px 8px; font-size: 13px; color: #d4d4d8; text-align: right;">$${Number(item.price).toFixed(2)}</td>
        <td style="padding: 12px 8px; font-size: 13px; color: #fbbf24; font-weight: bold; text-align: right;">$${(Number(item.price) * item.quantity).toFixed(2)}</td>
      </tr>
    `
    )
    .join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>LUXE Official Tax Invoice #${invoiceNumber}</title>
      </head>
      <body style="margin: 0; padding: 24px; background-color: #09090b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f4f4f5;">
        <div style="max-width: 640px; margin: 0 auto; background-color: #121215; border: 1px solid #27272a; border-radius: 4px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
          <!-- Header Banner -->
          <div style="padding: 28px 32px; background: linear-gradient(135deg, #18181b 0%, #09090b 100%); border-bottom: 1px solid #3f3f46;">
            <table style="width: 100%;">
              <tr>
                <td>
                  <span style="font-size: 24px; font-weight: 900; letter-spacing: 4px; color: #fbbf24; font-family: serif;">LUXE</span>
                  <span style="display: block; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #a1a1aa; margin-top: 4px;">Haute Horlogerie & Verified Luxury</span>
                </td>
                <td style="text-align: right;">
                  <span style="display: inline-block; padding: 4px 10px; background-color: rgba(251, 191, 36, 0.1); border: 1px solid rgba(251, 191, 36, 0.3); border-radius: 2px; font-size: 11px; font-family: monospace; color: #fbbf24; font-weight: bold;">
                    OFFICIAL TAX INVOICE
                  </span>
                </td>
              </tr>
            </table>
          </div>

          <!-- Document Metadata -->
          <div style="padding: 24px 32px; border-bottom: 1px solid #27272a;">
            <table style="width: 100%; font-size: 12px; color: #a1a1aa;">
              <tr>
                <td style="vertical-align: top; width: 50%;">
                  <p style="margin: 0 0 4px 0; font-family: monospace; text-transform: uppercase; color: #71717a;">Invoice Number</p>
                  <p style="margin: 0; font-size: 14px; font-weight: bold; color: #f4f4f5; font-family: monospace;">#${invoiceNumber}</p>
                  <p style="margin: 4px 0 0 0; color: #a1a1aa;">Date: ${invoiceDate}</p>
                  <p style="margin: 4px 0 0 0; color: #a1a1aa;">Payment Mode: <span style="color: #f4f4f5; font-weight: bold;">${order.paymentMethod || 'Card'}</span></p>
                </td>
                <td style="vertical-align: top; width: 50%;">
                  <p style="margin: 0 0 4px 0; font-family: monospace; text-transform: uppercase; color: #71717a;">Billed & Delivered To</p>
                  <p style="margin: 0; font-size: 13px; font-weight: bold; color: #f4f4f5;">${shipping.fullName || 'Valued LUXE Client'}</p>
                  <p style="margin: 2px 0 0 0; color: #a1a1aa;">${shipping.street || ''}</p>
                  <p style="margin: 2px 0 0 0; color: #a1a1aa;">${shipping.city || ''}, ${shipping.state || ''} ${shipping.zipCode || ''}</p>
                  <p style="margin: 2px 0 0 0; color: #a1a1aa;">${shipping.country || 'US'}</p>
                </td>
              </tr>
            </table>
          </div>

          <!-- Items Table -->
          <div style="padding: 24px 32px;">
            <p style="margin: 0 0 12px 0; font-size: 11px; font-family: monospace; text-transform: uppercase; letter-spacing: 1.5px; color: #fbbf24;">
              Authorized Items Summary
            </p>
            <table style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="border-bottom: 2px solid #3f3f46; text-align: left;">
                  <th style="padding: 8px; font-size: 11px; font-family: monospace; text-transform: uppercase; color: #a1a1aa;">Item Description</th>
                  <th style="padding: 8px; font-size: 11px; font-family: monospace; text-transform: uppercase; color: #a1a1aa; text-align: center;">Qty</th>
                  <th style="padding: 8px; font-size: 11px; font-family: monospace; text-transform: uppercase; color: #a1a1aa; text-align: right;">Unit Price</th>
                  <th style="padding: 8px; font-size: 11px; font-family: monospace; text-transform: uppercase; color: #a1a1aa; text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
          </div>

          <!-- Totals Calculation -->
          <div style="padding: 0 32px 24px 32px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <tr>
                <td style="padding: 4px 0; color: #a1a1aa;">Subtotal:</td>
                <td style="padding: 4px 0; text-align: right; color: #f4f4f5; font-family: monospace;">$${Number(order.subtotal || 0).toFixed(2)}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #a1a1aa;">White-Glove Insured Shipping:</td>
                <td style="padding: 4px 0; text-align: right; color: ${order.shippingCost === 0 ? '#34d399' : '#f4f4f5'}; font-family: monospace;">
                  ${order.shippingCost === 0 ? 'FREE (Complimentary)' : `$${Number(order.shippingCost).toFixed(2)}`}
                </td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #a1a1aa;">Estimated Tax (8%):</td>
                <td style="padding: 4px 0; text-align: right; color: #f4f4f5; font-family: monospace;">$${Number(order.tax || 0).toFixed(2)}</td>
              </tr>
              ${
                order.discount > 0
                  ? `
                <tr>
                  <td style="padding: 4px 0; color: #34d399;">Promotional Savings:</td>
                  <td style="padding: 4px 0; text-align: right; color: #34d399; font-family: monospace;">-$${Number(order.discount).toFixed(2)}</td>
                </tr>
              `
                  : ''
              }
              <tr style="border-top: 1px solid #3f3f46;">
                <td style="padding: 12px 0 0 0; font-size: 16px; font-weight: bold; color: #ffffff;">Final Total Paid:</td>
                <td style="padding: 12px 0 0 0; text-align: right; font-size: 18px; font-weight: bold; color: #fbbf24; font-family: monospace;">
                  $${Number(order.total).toFixed(2)}
                </td>
              </tr>
            </table>
          </div>

          <!-- Authenticity Guarantee Badge -->
          ${
            includeCertificate
              ? `
            <div style="margin: 0 32px 24px 32px; padding: 16px; background-color: rgba(52, 211, 153, 0.05); border: 1px solid rgba(52, 211, 153, 0.25); border-radius: 4px;">
              <table style="width: 100%;">
                <tr>
                  <td style="width: 32px; vertical-align: top; font-size: 20px;">🛡️</td>
                  <td style="font-size: 12px; color: #d1fae5; line-height: 1.5;">
                    <strong style="color: #34d399;">Certified Luxury Authenticity Seal Included:</strong><br/>
                    This merchandise has been double-verified and inspected by certified master horologists and appraisers. Protected by the LUXE 100% Lifetime Authenticity Guarantee.
                  </td>
                </tr>
              </table>
            </div>
          `
              : ''
          }

          <!-- Footer -->
          <div style="padding: 20px 32px; background-color: #0c0c0e; border-top: 1px solid #27272a; text-align: center; font-size: 11px; color: #71717a;">
            <p style="margin: 0 0 6px 0;">This official tax invoice was automatically generated for ${recipientEmail}.</p>
            <p style="margin: 0;">LUXE Maison d'Elegance • 100 Luxury Blvd, Suite 500, New York, NY 10001 • Tax ID: 84-2910394-LX</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const { transporter, isLiveSMTP } = await getTransporter();

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || '"LUXE Concierge" <concierge@luxe.com>',
    to: recipientEmail,
    subject: `Official Tax Invoice & Certified Receipt — #${invoiceNumber}`,
    html: htmlContent,
  });

  const previewUrl = !isLiveSMTP ? nodemailer.getTestMessageUrl(info) : null;

  return {
    success: true,
    messageId: info.messageId,
    previewUrl,
    isLiveSMTP,
    invoiceNumber,
  };
}
