import React, { useState } from 'react';
import { X, Printer, Download, Eye, FileText, Smartphone } from 'lucide-react';
import { QuotationRecord, ShopProfile } from '../types';
import { formatRupees, formatDate } from '../utils/formatters';

interface PrintModalProps {
  isOpen: boolean;
  type: 'quotation' | 'bill';
  data: QuotationRecord | null;
  shopProfile: ShopProfile;
  onClose: () => void;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  isOpen,
  type,
  data,
  shopProfile,
  onClose,
}) => {
  const [printFormat, setPrintFormat] = useState<'standard' | 'thermal58' | 'thermal80'>('standard');

  if (!isOpen || !data) return null;

  const handlePrint = () => {
    window.print();
  };

  const isQuotation = type === 'quotation';
  const docTitle = isQuotation ? 'ESTIMATE / QUOTATION' : 'TAX INVOICE';
  const safeItems = Array.isArray(data.items) ? data.items : [];
  const safeNum = (v: unknown, fallback = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  const safeSubtotal = safeNum(data.subtotal, 0);
  const safeDiscount = safeNum(data.discount, 0);
  const safeTaxPercent = safeNum(data.taxPercent, 0);
  const safeTaxAmount = safeNum(data.taxAmount, 0);
  const safeGrandTotal = safeNum(data.grandTotal ?? (data as any).finalAmount, 0);
  const hasLineDiscounts = safeItems.some((i) => safeNum(i?.discountPercent, 0) > 0);
  const hasBankInfo = Boolean(
    shopProfile.bankName ||
      shopProfile.accountHolder ||
      shopProfile.accountNumber ||
      shopProfile.ifscCode ||
      shopProfile.branchName
  );
  const qrUrl = (shopProfile.qrCodeUrl || '').trim();
  const sigUrl = (shopProfile.signatureUrl || '').trim();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
      <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[95vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 my-auto print:max-w-none print:max-h-none print:rounded-none print:border-none print:shadow-none print:block print:m-0">
        {/* Top Controls Bar (hidden during browser print) */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50 rounded-t-3xl print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Print Mode:
            </span>
            <div className="flex bg-slate-200/80 p-0.5 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setPrintFormat('standard')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  printFormat === 'standard'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Standard A4 / A5
              </button>
              <button
                onClick={() => setPrintFormat('thermal80')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  printFormat === 'thermal80'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm Thermal
              </button>
              <button
                onClick={() => setPrintFormat('thermal58')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  printFormat === 'thermal58'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                58mm Thermal
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Now</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Area (block container + mx-auto sheet prevents flex height clipping) */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-100 print:overflow-visible print:p-0 print:bg-white">
          {printFormat === 'standard' ? (
            // Standard A4 Layout
            <div className="bg-white w-full max-w-2xl mx-auto p-5 sm:p-7 rounded-xl shadow-xs border border-slate-200 text-slate-900 space-y-4 print:max-w-none print:m-0 print:p-0 print:border-none print:shadow-none print:rounded-none print:space-y-3">
              {/* Header */}
              <div className="flex justify-between items-start gap-3 border-b border-slate-200 pb-4 print:pb-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 print:w-10 print:h-10">
                    <img
                      src={shopProfile.logo || '/logos/ic_stock_logo.png'}
                      alt="Logo"
                      className="w-full h-full object-cover"
                      onError={(e) => ((e.target as HTMLElement).style.display = 'none')}
                    />
                  </div>
                  <div>
                    <h1 className="text-lg sm:text-xl font-black text-slate-900 leading-tight print:text-base">
                      {shopProfile.name}
                    </h1>
                    {shopProfile.tagline && (
                      <p className="text-xs text-slate-500 font-medium print:text-[11px]">
                        {shopProfile.tagline}
                      </p>
                    )}
                    {shopProfile.address && (
                      <p className="text-xs text-slate-600 mt-0.5 max-w-xs print:text-[11px]">
                        {shopProfile.address}
                      </p>
                    )}
                    {(shopProfile.phone || shopProfile.gstin) && (
                      <div className="text-[11px] text-slate-500 mt-0.5 print:text-[10px]">
                        {shopProfile.phone && (
                          <span>
                            Tel: <strong>{shopProfile.phone}</strong>
                          </span>
                        )}
                        {shopProfile.phone && shopProfile.gstin && <span> · </span>}
                        {shopProfile.gstin && (
                          <span>
                            GSTIN: <strong>{shopProfile.gstin}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-black tracking-widest text-blue-600 uppercase block print:text-[11px]">
                    {docTitle}
                  </span>
                  <div className="font-mono text-sm font-bold text-slate-900 mt-0.5 print:text-xs">
                    #{data.quotationNo}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 print:text-[11px]">
                    Date: <strong>{formatDate(data.date)}</strong>
                  </div>
                  {data.validUntil && (
                    <div className="text-xs text-slate-500 print:text-[11px]">
                      Valid Until: <strong>{formatDate(data.validUntil)}</strong>
                    </div>
                  )}
                </div>
              </div>

              {/* Bill To Info */}
              <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-100 flex justify-between gap-4 text-xs print:p-2.5 print:rounded-lg">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Estimate For / Customer
                  </span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5 print:text-xs">
                    {data.customerName}
                  </p>
                  {data.customerPhone && (
                    <p className="text-slate-600 mt-0.5 print:text-[11px]">
                      Phone: {data.customerPhone}
                    </p>
                  )}
                  {data.customerAddress && (
                    <p className="text-slate-600 mt-0.5 print:text-[11px]">
                      {data.customerAddress}
                    </p>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Status
                  </span>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase mt-1 bg-blue-100 text-blue-800 print:text-[10px]">
                    {data.status}
                  </span>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-xs text-left print:text-[11px]">
                  <thead>
                    <tr className="border-b-2 border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-2 px-1.5 print:py-1">#</th>
                      <th className="py-2 px-1.5 print:py-1">Item Description</th>
                      <th className="py-2 px-1.5 text-center print:py-1">Qty</th>
                      <th className="py-2 px-1.5 text-right print:py-1">Unit Rate</th>
                      {hasLineDiscounts && (
                        <th className="py-2 px-1.5 text-right print:py-1">Disc %</th>
                      )}
                      <th className="py-2 px-1.5 text-right print:py-1">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {safeItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 print:break-inside-avoid">
                        <td className="py-2 px-1.5 text-slate-400 print:py-1">{idx + 1}</td>
                        <td className="py-2 px-1.5 font-medium text-slate-900 print:py-1">
                          {item?.name || 'Item'}
                          {item?.code && (
                            <span className="text-[10px] text-slate-400 font-mono ml-1.5">
                              ({item.code})
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-1.5 text-center font-bold whitespace-nowrap print:py-1">
                          {safeNum(item?.qty, 0)} {item?.unit || 'pcs'}
                        </td>
                        <td className="py-2 px-1.5 text-right text-slate-600 whitespace-nowrap print:py-1">
                          ₹{safeNum(item?.unitPrice, 0).toFixed(2)}
                        </td>
                        {hasLineDiscounts && (
                          <td className="py-2 px-1.5 text-right text-emerald-600 font-medium print:py-1">
                            {safeNum(item?.discountPercent, 0) > 0
                              ? `${safeNum(item?.discountPercent, 0)}%`
                              : '—'}
                          </td>
                        )}
                        <td className="py-2 px-1.5 text-right font-bold text-slate-900 whitespace-nowrap print:py-1">
                          ₹{safeNum(item?.total, 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals & GST breakdown */}
              <div className="flex justify-end pt-1 print:break-inside-avoid">
                <div className="w-full sm:w-64 space-y-1 text-xs text-slate-600 border-t border-slate-200 pt-2.5 print:text-[11px] print:pt-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="font-semibold text-slate-900">
                      {formatRupees(safeSubtotal)}
                    </span>
                  </div>

                  {safeDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Discount:</span>
                      <span className="font-semibold">- {formatRupees(safeDiscount)}</span>
                    </div>
                  )}

                  {safeTaxPercent > 0 && (
                    <div className="flex justify-between">
                      <span>GST ({safeTaxPercent}%):</span>
                      <span className="font-semibold text-slate-900">
                        {formatRupees(safeTaxAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-baseline pt-1.5 border-t border-slate-300 font-bold text-slate-900">
                    <span className="text-sm print:text-xs">Grand Total:</span>
                    <span className="text-lg font-black text-blue-600 print:text-base">
                      {formatRupees(safeGrandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes, Bank Details, QR Code & Signatory Footer */}
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 text-xs text-slate-500 print:pt-2.5 print:flex-row print:items-end print:break-inside-avoid">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {qrUrl && (
                    <div className="w-20 h-20 rounded-lg border border-slate-200 bg-white p-1 shrink-0 print:w-16 print:h-16">
                      <img
                        src={qrUrl}
                        alt="Payment QR Code"
                        className="w-full h-full object-contain"
                        onError={(e) => ((e.target as HTMLElement).style.display = 'none')}
                      />
                    </div>
                  )}

                  <div className="space-y-1 min-w-0">
                    <span className="font-bold text-slate-700 uppercase text-[10px] tracking-wider block">
                      Terms & Payment Info
                    </span>
                    <p className="text-[11px] leading-snug print:text-[10px]">
                      {data.notes || 'Goods once sold will not be taken back.'}
                    </p>
                    {shopProfile.upiId && (
                      <p className="text-[11px] font-semibold text-blue-600 print:text-[10px]">
                        Pay via UPI: {shopProfile.upiId}
                      </p>
                    )}
                    {hasBankInfo && (
                      <div className="text-[10px] text-slate-600 space-y-0.5 pt-0.5 leading-tight">
                        {shopProfile.bankName && (
                          <p>
                            Bank: <strong>{shopProfile.bankName}</strong>
                            {shopProfile.branchName ? ` (${shopProfile.branchName})` : ''}
                          </p>
                        )}
                        {shopProfile.accountHolder && (
                          <p>A/C Holder: <strong>{shopProfile.accountHolder}</strong></p>
                        )}
                        {(shopProfile.accountNumber || shopProfile.ifscCode) && (
                          <p className="font-mono">
                            {shopProfile.accountNumber ? `A/C: ${shopProfile.accountNumber}` : ''}
                            {shopProfile.accountNumber && shopProfile.ifscCode ? ' · ' : ''}
                            {shopProfile.ifscCode ? `IFSC: ${shopProfile.ifscCode}` : ''}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-center sm:text-right shrink-0 space-y-2 print:text-right">
                  <span className="text-[10px] text-slate-400 block">
                    For {shopProfile.name}
                  </span>
                  {sigUrl ? (
                    <div className="h-12 flex items-center justify-center sm:justify-end print:h-10 print:justify-end">
                      <img
                        src={sigUrl}
                        alt="Authorized Signature"
                        className="max-h-full max-w-[140px] object-contain"
                        onError={(e) => ((e.target as HTMLElement).style.display = 'none')}
                      />
                    </div>
                  ) : (
                    <div className="h-8 print:h-6" />
                  )}
                  <div className="border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-700 uppercase">
                    Authorized Signatory
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // Thermal Receipt Monospace View (58mm or 80mm)
            <div
              className={`bg-white mx-auto p-4 rounded-xl shadow-xs border border-slate-200 font-mono text-slate-900 text-xs leading-tight print:border-none print:shadow-none print:rounded-none print:p-0 ${
                printFormat === 'thermal80' ? 'w-[320px]' : 'w-[240px]'
              }`}
            >
              <div className="text-center space-y-0.5">
                <h2 className="text-sm font-black uppercase">{shopProfile.name}</h2>
                {shopProfile.phone && (
                  <p className="text-[10px] text-slate-600">{shopProfile.phone}</p>
                )}
                {shopProfile.gstin && (
                  <p className="text-[9px] text-slate-500">GST: {shopProfile.gstin}</p>
                )}
                <div className="border-b border-dashed border-slate-400 my-2" />
                <p className="font-bold uppercase text-[11px]">{docTitle}</p>
                <p className="text-[10px]">
                  Ref: #{data.quotationNo} · {data.date}
                </p>
                {data.customerName && (
                  <p className="text-[10px] text-slate-700">Cust: {data.customerName}</p>
                )}
                <div className="border-b border-dashed border-slate-400 my-2" />
              </div>

              {/* Item Lines */}
              <div className="space-y-1 py-1 text-[11px]">
                {safeItems.map((it, idx) => (
                  <div key={idx}>
                    <div className="font-semibold truncate">{it?.name || 'Item'}</div>
                    <div className="flex justify-between text-slate-600 text-[10px]">
                      <span>
                        {safeNum(it?.qty, 0)} {it?.unit || 'pcs'} @ {safeNum(it?.unitPrice, 0)}
                      </span>
                      <span className="font-bold text-slate-900">
                        ₹{safeNum(it?.total, 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-b border-dashed border-slate-400 my-2" />

              {/* Totals */}
              <div className="space-y-0.5 text-right text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{safeSubtotal.toFixed(2)}</span>
                </div>
                {safeDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount:</span>
                    <span>-₹{safeDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm pt-1 border-t border-slate-200">
                  <span>TOTAL:</span>
                  <span>₹{safeGrandTotal.toFixed(2)}</span>
                </div>
              </div>

              <div className="border-b border-dashed border-slate-400 my-2" />

              <div className="text-center text-[10px] text-slate-500 pt-1 space-y-1">
                <p>Thank you! Visit again.</p>
                {shopProfile.upiId && <p>UPI: {shopProfile.upiId}</p>}
                {qrUrl && (
                  <img
                    src={qrUrl}
                    alt="UPI QR"
                    className="w-20 h-20 mx-auto object-contain rounded border border-slate-200 p-0.5"
                    onError={(e) => ((e.target as HTMLElement).style.display = 'none')}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
