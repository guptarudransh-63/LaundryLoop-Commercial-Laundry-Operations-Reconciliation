import React, { useState, useEffect } from 'react';
import {
  Receipt,
  Plus,
  CreditCard,
  Printer,
  Calendar,
  Building2,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  DollarSign,
  ArrowRight,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const BillingPage: React.FC = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [selectedInvoiceDetail, setSelectedInvoiceDetail] = useState<any | null>(null);

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // Forms
  const [genForm, setGenForm] = useState({
    clientId: '',
    periodStart: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    periodEnd: new Date().toISOString().split('T')[0],
    adjustmentsAmount: 0,
    notes: 'Monthly institutional laundry billing cycle',
  });

  const [paymentForm, setPaymentForm] = useState({
    invoiceId: '',
    amount: 1000,
    paymentMethod: 'bank_transfer',
    transactionReference: 'NEFT-AXIS-9921',
    notes: 'Partial payment on account',
  });

  const loadData = async () => {
    try {
      const [invData, cliData] = await Promise.all([
        api.get<any[]>('/billing'),
        api.get<any[]>('/clients'),
      ]);
      setInvoices(invData || []);
      setClients(cliData || []);
    } catch (err) {
      console.error('Failed to load billing data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePreviewInvoice = async () => {
    if (!genForm.clientId) {
      alert('Please select a client first');
      return;
    }
    setIsPreviewLoading(true);
    try {
      const data = await api.post('/billing/preview', genForm);
      setPreviewData(data);
    } catch (err: any) {
      alert(err.message || 'Error generating invoice preview');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const invoice = await api.post<any>('/billing/generate', genForm);
      setShowGenerateModal(false);
      setPreviewData(null);
      loadData();
      handleViewInvoice(invoice._id);
    } catch (err: any) {
      alert(err.message || 'Error issuing invoice');
    }
  };

  const handleViewInvoice = async (id: string) => {
    try {
      const data = await api.get<any>(`/billing/${id}`);
      setSelectedInvoiceDetail(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/billing/payments', paymentForm);
      setShowPaymentModal(false);
      loadData();
      if (selectedInvoiceDetail) {
        handleViewInvoice(selectedInvoiceDetail.invoice._id);
      }
    } catch (err: any) {
      alert(err.message || 'Error recording payment');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge variant="success">PAID</Badge>;
      case 'partially_paid':
        return <Badge variant="warning">PARTIAL PAYMENT</Badge>;
      case 'issued':
        return <Badge variant="info">ISSUED / DUE</Badge>;
      case 'overdue':
        return <Badge variant="danger">OVERDUE</Badge>;
      default:
        return <Badge>{status.toUpperCase()}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Billing & Invoicing
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Generate invoices from confirmed service records, track GST, and record partial/full settlements
          </p>
        </div>
        {user?.role !== 'client' && (
          <Button size="sm" onClick={() => setShowGenerateModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Create Invoice
          </Button>
        )}
      </div>

      {/* Invoices Table */}
      <Card title="Invoice Register" subtitle={`Showing ${invoices.length} billing records`}>
        {invoices.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No invoices generated yet. Click &quot;Create Invoice&quot; to issue an invoice from confirmed service records.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                  <th className="px-4 py-3 text-right">GST (18%)</th>
                  <th className="px-4 py-3 text-right">Total (₹)</th>
                  <th className="px-4 py-3 text-right">Balance Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {inv.clientId?.organizationName || 'Client'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {inv.clientGstinSnapshot || 'Non-GST'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-[11px]">
                      {new Date(inv.billingPeriodStart).toLocaleDateString()} -{' '}
                      {new Date(inv.billingPeriodEnd).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      ₹{inv.subtotal.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      ₹{inv.taxAmount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      ₹{inv.totalAmount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      {inv.balanceDue > 0 ? (
                        <span className="text-rose-600">₹{inv.balanceDue.toLocaleString()}</span>
                      ) : (
                        <span className="text-emerald-600">Settled</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(inv.status)}</td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        onClick={() => handleViewInvoice(inv._id)}
                        className="px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 rounded"
                      >
                        Printable View
                      </button>
                      {inv.balanceDue > 0 && user?.role !== 'client' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setPaymentForm({
                              ...paymentForm,
                              invoiceId: inv._id,
                              amount: inv.balanceDue,
                            });
                            setShowPaymentModal(true);
                          }}
                        >
                          <CreditCard className="w-3.5 h-3.5 mr-1" />
                          Pay
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Printable Invoice View Modal */}
      {selectedInvoiceDetail && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-8 shadow-xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto print:p-0 print:border-none print:shadow-none">
            {/* Header & Actions */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-brand-600 tracking-wider uppercase">
                  Tax Invoice
                </span>
                <h2 className="text-2xl font-black text-slate-900 font-mono mt-0.5">
                  {selectedInvoiceDetail.invoice.invoiceNumber}
                </h2>
                <div className="text-xs text-slate-500 mt-1">
                  Issue Date: {new Date(selectedInvoiceDetail.invoice.issueDate).toLocaleDateString()} | Due Date:{' '}
                  {new Date(selectedInvoiceDetail.invoice.dueDate).toLocaleDateString()}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button size="sm" variant="outline" onClick={() => window.print()}>
                  <Printer className="w-3.5 h-3.5 mr-1" />
                  Print / Save PDF
                </Button>
                <button
                  onClick={() => setSelectedInvoiceDetail(null)}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Billed To / Billed From */}
            <div className="grid grid-cols-2 gap-6 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Billed To (Client):
                </span>
                <span className="font-bold text-slate-900 text-sm">
                  {selectedInvoiceDetail.invoice.clientId?.organizationName}
                </span>
                <div className="text-slate-600 mt-1">
                  {selectedInvoiceDetail.invoice.clientBillingAddressSnapshot?.street || 'Campus Branch'},{' '}
                  {selectedInvoiceDetail.invoice.clientBillingAddressSnapshot?.city || 'City'}
                </div>
                <div className="text-slate-700 font-mono font-medium mt-1">
                  GSTIN: {selectedInvoiceDetail.invoice.clientGstinSnapshot || 'N/A (Exempt/Unregistered)'}
                </div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Service Provider:
                </span>
                <span className="font-bold text-slate-900 text-sm">LaundryLoop Commercial Operations</span>
                <div className="text-slate-600 mt-1">Industrial Area, Hub Facility, New Delhi</div>
                <div className="text-slate-700 font-mono font-medium mt-1">GSTIN: 07AABCL1234F1Z9</div>
                <div className="text-slate-500 mt-1">
                  Billing Period: {new Date(selectedInvoiceDetail.invoice.billingPeriodStart).toLocaleDateString()} -{' '}
                  {new Date(selectedInvoiceDetail.invoice.billingPeriodEnd).toLocaleDateString()}
                </div>
              </div>
            </div>

            {/* Line Items Snapshot */}
            <div>
              <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-2.5">Item Description</th>
                    <th className="px-4 py-2.5 text-center">Quantity</th>
                    <th className="px-4 py-2.5 text-right">Unit Price (₹)</th>
                    <th className="px-4 py-2.5 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedInvoiceDetail.lineItems.map((li: any) => (
                    <tr key={li._id}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{li.description}</td>
                      <td className="px-4 py-2.5 text-center font-bold text-slate-800">
                        {li.quantityBilled}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600">
                        ₹{li.unitPrice.toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                        ₹{li.lineSubtotal.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Summary */}
            <div className="flex justify-end">
              <div className="w-64 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Subtotal:</span>
                  <span className="font-semibold text-slate-900">
                    ₹{selectedInvoiceDetail.invoice.subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">
                    CGST (9%) + SGST (9%):
                  </span>
                  <span className="font-semibold text-slate-900">
                    ₹{selectedInvoiceDetail.invoice.taxAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b-2 border-slate-900 text-sm">
                  <span className="font-bold text-slate-900">Final Total:</span>
                  <span className="font-black text-brand-700">
                    ₹{selectedInvoiceDetail.invoice.totalAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-slate-600">
                  <span>Amount Paid:</span>
                  <span className="font-semibold text-emerald-600">
                    - ₹{selectedInvoiceDetail.invoice.paidAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 bg-slate-100 p-2 rounded-lg font-bold">
                  <span className="text-slate-900">Balance Due:</span>
                  <span className="text-rose-600">
                    ₹{selectedInvoiceDetail.invoice.balanceDue.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Records */}
            {selectedInvoiceDetail.payments && selectedInvoiceDetail.payments.length > 0 && (
              <div className="pt-4 border-t border-slate-100 text-xs">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[10px] mb-2">
                  Recorded Payments History
                </h4>
                <div className="space-y-1.5">
                  {selectedInvoiceDetail.payments.map((p: any) => (
                    <div
                      key={p._id}
                      className="p-2.5 bg-emerald-50/50 border border-emerald-200 rounded-lg flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-emerald-800 font-mono">
                          {p.paymentReference}
                        </span>{' '}
                        — <span className="capitalize">{p.paymentMethod.replace(/_/g, ' ')}</span>
                        <div className="text-slate-500 text-[10px]">
                          Ref: {p.transactionReference || 'N/A'} | Date:{' '}
                          {new Date(p.paymentDate).toLocaleDateString()}
                        </div>
                      </div>
                      <span className="font-bold text-emerald-700 text-sm">
                        + ₹{p.amount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Generate Invoice Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Issue Monthly Invoice</h3>
              <button onClick={() => setShowGenerateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateInvoice} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select Client Organization *</label>
                <select
                  required
                  value={genForm.clientId}
                  onChange={(e) => setGenForm({ ...genForm, clientId: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="">-- Choose Client --</option>
                  {clients.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.organizationName} ({c.clientCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Billing Period Start *</label>
                  <input
                    type="date"
                    required
                    value={genForm.periodStart}
                    onChange={(e) => setGenForm({ ...genForm, periodStart: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Billing Period End *</label>
                  <input
                    type="date"
                    required
                    value={genForm.periodEnd}
                    onChange={(e) => setGenForm({ ...genForm, periodEnd: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <Button type="button" size="sm" variant="outline" onClick={handlePreviewInvoice} isLoading={isPreviewLoading}>
                  Calculate Billable Preview
                </Button>
              </div>

              {/* Preview Line Items */}
              {previewData && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-semibold text-slate-800">Preview Line Items:</div>
                  <div className="space-y-1">
                    {previewData.lineItems.map((li: any, idx: number) => (
                      <div key={idx} className="flex justify-between py-1 border-b border-slate-100">
                        <span>
                          {li.quantityBilled}x {li.description} (@ ₹{li.unitPrice})
                        </span>
                        <span className="font-semibold">₹{li.lineSubtotal}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 flex justify-between font-bold text-slate-900 border-t border-slate-200">
                    <span>Total with {previewData.taxRatePercent}% GST:</span>
                    <span className="text-brand-700">₹{previewData.totalAmount}</span>
                  </div>
                </div>
              )}

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowGenerateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Issue Official Invoice</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Record Invoice Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min={0.01}
                  step="any"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Method *</label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="bank_transfer">Bank Transfer / NEFT / RTGS</option>
                  <option value="upi">UPI / Instant Payment</option>
                  <option value="cheque">Cheque</option>
                  <option value="cash">Cash Receipt</option>
                  <option value="credit">Account Credit Note</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Reference / UTR / Cheque #</label>
                <input
                  type="text"
                  required
                  value={paymentForm.transactionReference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono uppercase"
                  placeholder="NEFT-991283"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Notes</label>
                <input
                  type="text"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowPaymentModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Record Payment & Settle</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
