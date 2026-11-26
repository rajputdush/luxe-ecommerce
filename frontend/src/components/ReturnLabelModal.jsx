import { useState, useEffect, useRef } from 'react';
import { X, Printer, Package, Truck, ShieldCheck } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

function BarcodeSvg() {
  const bars = [
    4, 1, 2, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 1, 2, 4, 1, 1, 2,
    2, 4, 1, 1, 2, 1, 4, 2, 1, 2, 4, 1, 1, 1, 2, 4, 2, 1, 4, 1, 1, 2,
    2, 1, 1, 4, 2, 1, 2, 1, 4, 1, 2, 2, 1, 4, 1, 1, 2, 4, 2, 1, 1, 2,
    4, 1, 2, 1, 4, 2, 1, 1, 2, 4, 1, 1, 2, 2, 1, 4, 2, 1, 1, 2, 4, 1,
    2, 1, 1, 4, 2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 3, 1, 1, 2, 4, 1, 2, 1
  ];
  let curX = 6;
  return (
    <svg
      viewBox="0 0 460 52"
      style={{ width: '100%', height: '52px', display: 'block' }}
      preserveAspectRatio="none"
    >
      {bars.map((width, idx) => {
        const x = curX;
        curX += width + (idx % 2 === 0 ? 2 : 1.5);
        if (curX > 454) return null;
        return (
          <rect
            key={idx}
            x={x}
            y="0"
            width={width}
            height="52"
            fill="#000000"
          />
        );
      })}
    </svg>
  );
}

export default function ReturnLabelModal({ returnId, isOpen, onClose }) {
  if (!isOpen || !returnId) return null;

  const [labelData, setLabelData] = useState(null);
  const [loading, setLoading] = useState(true);
  const printAreaRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    api.get(`/returns/${returnId}/label`)
      .then(({ data }) => setLabelData(data))
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load return shipping label');
      })
      .finally(() => setLoading(false));
  }, [returnId]);

  const handlePrint = () => {
    const printContent = printAreaRef.current;
    if (!printContent) return;

    // Grab all stylesheets from the parent page
    let stylesHtml = '';
    document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
      stylesHtml += node.outerHTML;
    });

    // Use isolated invisible iframe
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>LUXE Return Shipping Label - ${labelData?.rmaNumber}</title>
          ${stylesHtml}
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm 15mm;
            }
            * {
              box-sizing: border-box;
            }
            html, body {
              background: #ffffff !important;
              color: #000000 !important;
              margin: 0 !important;
              padding: 0 !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .print-page-wrapper {
              width: 100%;
              max-width: 660px;
              margin: 0 auto;
              padding: 10px 0;
            }
            .return-label-card {
              border: 2px solid #000000 !important;
              padding: 24px !important;
              background: #ffffff !important;
              color: #000000 !important;
              border-radius: 2px !important;
            }
            .header-row {
              display: flex !important;
              justify-content: space-between !important;
              align-items: center !important;
              border-bottom: 2px solid #000000 !important;
              padding-bottom: 12px !important;
            }
            .logo-square {
              width: 32px !important;
              height: 32px !important;
              background: #000000 !important;
              color: #ffffff !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              font-weight: bold !important;
              font-size: 14px !important;
            }
            .postage-badge {
              background: #000000 !important;
              color: #ffffff !important;
              padding: 4px 10px !important;
              font-size: 11px !important;
              font-weight: bold !important;
              font-family: monospace !important;
              display: inline-block !important;
            }
            .barcode-section {
              margin: 14px 0 8px 0 !important;
              text-align: center !important;
            }
            .address-columns {
              display: flex !important;
              gap: 20px !important;
              border-top: 2px solid #000000 !important;
              border-bottom: 2px solid #000000 !important;
              padding: 14px 0 !important;
              margin: 12px 0 !important;
              font-size: 12px !important;
              line-height: 1.5 !important;
            }
            .address-col-left {
              flex: 1 !important;
              border-right: 1px solid #d1d5db !important;
              padding-right: 16px !important;
            }
            .address-col-right {
              flex: 1 !important;
            }
            .meta-strip {
              display: flex !important;
              justify-content: space-between !important;
              align-items: center !important;
              background: #f3f4f6 !important;
              border: 1px solid #d1d5db !important;
              padding: 8px 12px !important;
              margin-bottom: 12px !important;
              font-family: monospace !important;
              font-size: 12px !important;
            }
            .items-manifest {
              border: 1px solid #e5e7eb !important;
              padding: 10px 12px !important;
              margin-bottom: 12px !important;
              background: #ffffff !important;
            }
            .manifest-item {
              display: flex !important;
              justify-content: space-between !important;
              align-items: center !important;
              border-bottom: 1px solid #f3f4f6 !important;
              padding: 4px 0 !important;
              font-size: 11px !important;
            }
            .instructions-list {
              border-top: 1px solid #d1d5db !important;
              padding-top: 10px !important;
              font-size: 10px !important;
              color: #4b5563 !important;
              line-height: 1.5 !important;
            }
          </style>
        </head>
        <body>
          <div class="print-page-wrapper">
            ${printContent.innerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-noir-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-noir-900 border border-noir-700 shadow-2xl rounded-sm my-8 text-left">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-noir-800">
          <div className="flex items-center gap-2">
            <Package size={16} className="text-gold-400" />
            <h3 className="font-display text-sm uppercase tracking-wider text-noir-100 font-bold">
              Prepaid Return Shipping Label
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={loading || !labelData}
              className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5 font-mono"
            >
              <Printer size={13} /> Print Label
            </button>
            <button
              onClick={onClose}
              className="text-noir-500 hover:text-noir-200 transition-colors p-1"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {loading ? (
            <div className="py-16 text-center text-xs font-mono text-noir-400">
              Generating official carrier label...
            </div>
          ) : !labelData ? (
            <div className="py-16 text-center text-xs text-red-400 font-mono">
              Unable to load label details.
            </div>
          ) : (
            <>
              {/* Visible Preview & Print Container */}
              <div ref={printAreaRef}>
                <div
                  className="return-label-card bg-white text-noir-950 p-6 rounded border-2 border-noir-950 font-sans shadow-inner"
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    border: '2px solid #000000',
                    padding: '24px',
                  }}
                >
                  {/* Header Strip */}
                  <div
                    className="header-row flex items-center justify-between border-b-2 border-noir-950 pb-3"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: '2px solid #000000',
                      paddingBottom: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        className="logo-square"
                        style={{
                          width: '32px',
                          height: '32px',
                          backgroundColor: '#000000',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 'bold',
                          fontSize: '14px',
                        }}
                      >
                        L
                      </div>
                      <div>
                        <h4
                          style={{
                            fontWeight: 'bold',
                            fontSize: '15px',
                            letterSpacing: '1px',
                            textTransform: 'uppercase',
                            margin: 0,
                          }}
                        >
                          LUXE EXPRESS RETURNS
                        </h4>
                        <p
                          style={{
                            fontSize: '10px',
                            fontFamily: 'monospace',
                            color: '#4b5563',
                            letterSpacing: '0.5px',
                            margin: '2px 0 0 0',
                          }}
                        >
                          PRIORITY PREPAID MERCHANDISE RETURN SERVICE
                        </p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span
                        className="postage-badge"
                        style={{
                          backgroundColor: '#000000',
                          color: '#ffffff',
                          padding: '4px 8px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          fontFamily: 'monospace',
                          display: 'inline-block',
                        }}
                      >
                        NO POSTAGE NECESSARY
                      </span>
                      <p
                        style={{
                          fontSize: '9px',
                          color: '#6b7280',
                          fontFamily: 'monospace',
                          margin: '3px 0 0 0',
                        }}
                      >
                        MAILED IN THE UNITED STATES
                      </p>
                    </div>
                  </div>

                  {/* Vector SVG Barcode Strip */}
                  <div className="barcode-section" style={{ margin: '14px 0 8px 0', textAlign: 'center' }}>
                    <BarcodeSvg />
                    <p
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '12px',
                        letterSpacing: '2px',
                        fontWeight: 'bold',
                        marginTop: '4px',
                      }}
                    >
                      {labelData.trackingNumber}
                    </p>
                  </div>

                  {/* Sender & Recipient Columns */}
                  <div
                    className="address-columns"
                    style={{
                      display: 'flex',
                      gap: '20px',
                      borderTop: '2px solid #000000',
                      borderBottom: '2px solid #000000',
                      padding: '14px 0',
                      margin: '12px 0',
                      fontSize: '12px',
                      lineHeight: '1.5',
                    }}
                  >
                    {/* From */}
                    <div
                      className="address-col-left"
                      style={{ flex: 1, borderRight: '1px solid #d1d5db', paddingRight: '16px' }}
                    >
                      <p
                        style={{
                          fontSize: '10px',
                          fontFamily: 'monospace',
                          fontWeight: 'bold',
                          color: '#6b7280',
                          textTransform: 'uppercase',
                          margin: '0 0 4px 0',
                        }}
                      >
                        FROM (CUSTOMER):
                      </p>
                      <p style={{ fontWeight: 'bold', fontSize: '13px', margin: '0 0 2px 0' }}>
                        {labelData.customerName}
                      </p>
                      <p style={{ color: '#374151', fontFamily: 'monospace', fontSize: '11px', margin: 0 }}>
                        {labelData.customerAddress?.street || 'Standard Customer Address'}
                      </p>
                      <p style={{ color: '#374151', fontFamily: 'monospace', fontSize: '11px', margin: 0 }}>
                        {labelData.customerAddress?.city}, {labelData.customerAddress?.state}{' '}
                        {labelData.customerAddress?.zip}
                      </p>
                    </div>

                    {/* To */}
                    <div className="address-col-right" style={{ flex: 1 }}>
                      <p
                        style={{
                          fontSize: '10px',
                          fontFamily: 'monospace',
                          fontWeight: 'bold',
                          color: '#6b7280',
                          textTransform: 'uppercase',
                          margin: '0 0 4px 0',
                        }}
                      >
                        DELIVER TO (DEPOT):
                      </p>
                      <p style={{ fontWeight: 'bold', fontSize: '13px', margin: '0 0 2px 0' }}>
                        {labelData.returnDestination.facility}
                      </p>
                      <p style={{ color: '#374151', fontFamily: 'monospace', fontSize: '11px', margin: 0 }}>
                        {labelData.returnDestination.address}
                      </p>
                      <p style={{ color: '#374151', fontFamily: 'monospace', fontSize: '11px', margin: 0 }}>
                        {labelData.returnDestination.city}, {labelData.returnDestination.state}{' '}
                        {labelData.returnDestination.zip}
                      </p>
                      <p
                        style={{
                          fontSize: '10px',
                          fontWeight: 'bold',
                          fontFamily: 'monospace',
                          color: '#000000',
                          margin: '2px 0 0 0',
                        }}
                      >
                        {labelData.returnDestination.dock}
                      </p>
                    </div>
                  </div>

                  {/* Metadata Row */}
                  <div
                    className="meta-strip"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      backgroundColor: '#f3f4f6',
                      border: '1px solid #d1d5db',
                      padding: '8px 12px',
                      marginBottom: '12px',
                      fontFamily: 'monospace',
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      <span style={{ color: '#6b7280', fontSize: '10px', display: 'block' }}>
                        RMA NUMBER:
                      </span>
                      <strong style={{ fontSize: '13px', color: '#000000' }}>
                        {labelData.rmaNumber}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: '#6b7280', fontSize: '10px', display: 'block' }}>
                        ORIGINAL ORDER:
                      </span>
                      <strong style={{ color: '#000000' }}>#{labelData.orderNumber}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#6b7280', fontSize: '10px', display: 'block' }}>
                        REFUND AMOUNT:
                      </span>
                      <strong style={{ fontSize: '13px', color: '#047857' }}>
                        ${labelData.refundAmount.toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  {/* Item Checklist */}
                  <div
                    className="items-manifest"
                    style={{
                      border: '1px solid #e5e7eb',
                      padding: '10px 12px',
                      marginBottom: '12px',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <p
                      style={{
                        fontSize: '10px',
                        fontFamily: 'monospace',
                        fontWeight: 'bold',
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        margin: '0 0 6px 0',
                      }}
                    >
                      Authorized Return Item(s):
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {(labelData.items || []).map((item, idx) => (
                        <div
                          key={idx}
                          className="manifest-item"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            borderBottom: '1px solid #f3f4f6',
                            paddingBottom: '4px',
                            fontSize: '11px',
                          }}
                        >
                          <span style={{ color: '#1f2937', fontWeight: 500 }}>
                            &bull; {item.name} &times; {item.quantity}
                          </span>
                          <span style={{ fontFamily: 'monospace', color: '#4b5563' }}>
                            ${(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Instructions */}
                  <div
                    className="instructions-list"
                    style={{
                      borderTop: '1px solid #d1d5db',
                      paddingTop: '10px',
                      fontSize: '10px',
                      color: '#4b5563',
                      lineHeight: '1.5',
                    }}
                  >
                    <p style={{ fontWeight: 'bold', color: '#000000', textTransform: 'uppercase', margin: '0 0 4px 0' }}>
                      Instructions:
                    </p>
                    <ol style={{ margin: 0, paddingLeft: '18px' }}>
                      {labelData.instructions.map((inst, i) => (
                        <li key={i}>{inst}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>

              {/* Action Buttons below preview */}
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs font-mono text-noir-400">
                  Prepaid Return Tracking: <strong className="text-gold-400">{labelData.trackingNumber}</strong>
                </p>
                <button
                  onClick={handlePrint}
                  className="btn-primary text-xs py-2 px-4 flex items-center gap-2 font-mono font-bold"
                >
                  <Printer size={14} /> Print Return Label
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
