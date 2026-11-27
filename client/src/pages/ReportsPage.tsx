import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Filter,
  FileSpreadsheet,
  Activity,
  Layers,
  ShieldAlert,
  ArrowUpRight,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const ReportsPage: React.FC = () => {
  const { user } = useAuth();
  const [reportData, setReportData] = useState<any | null>(null);
  const [activeReport, setActiveReport] = useState<'movements' | 'exceptions' | 'invoices'>('movements');

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const data = await api.get<any>('/dashboard/reports');
        setReportData(data);
      } catch (err) {
        console.error('Failed to load reports:', err);
      }
    };
    fetchReports();
  }, []);

  const movements = reportData?.movements || [];
  const exceptions = reportData?.exceptions || [];
  const invoices = reportData?.invoices || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Operational & Financial Audit Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Immutable movement ledger events, batch processing outcomes, exception logs, and financial records
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-4 text-xs font-semibold">
        <button
          onClick={() => setActiveReport('movements')}
          className={`pb-2.5 px-1 border-b-2 transition-colors ${
            activeReport === 'movements'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Inventory Movement Ledger ({movements.length})
        </button>
        <button
          onClick={() => setActiveReport('exceptions')}
          className={`pb-2.5 px-1 border-b-2 transition-colors ${
            activeReport === 'exceptions'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Damage & Rewash Audits ({exceptions.length})
        </button>
        <button
          onClick={() => setActiveReport('invoices')}
          className={`pb-2.5 px-1 border-b-2 transition-colors ${
            activeReport === 'invoices'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Financial Invoicing Ledger ({invoices.length})
        </button>
      </div>

      {/* Tab 1: Movements Ledger */}
      {activeReport === 'movements' && (
        <Card
          title="Immutable Inventory Movement Ledger"
          subtitle="Every physical item intake, allocation, QC transition, dispatch, and delivery confirmation"
        >
          {movements.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No inventory movements recorded yet. Run operations to generate ledger records.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Movement Type</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-center">Quantity</th>
                    <th className="px-4 py-3">Source Ref</th>
                    <th className="px-4 py-3">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.map((m: any) => (
                    <tr key={m._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                        {new Date(m.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        <Badge
                          variant={
                            m.movementType.includes('PASS') || m.movementType.includes('CONFIRM')
                              ? 'success'
                              : m.movementType.includes('DAMAGE') || m.movementType.includes('DISPUTE')
                              ? 'danger'
                              : m.movementType.includes('REWASH')
                              ? 'warning'
                              : 'info'
                          }
                          className="font-mono text-[10px]"
                        >
                          {m.movementType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {m.clientId?.organizationName || 'Client'}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {m.categoryId?.name || 'Garment Category'}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900">
                        {m.quantity}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500 text-[11px]">
                        {m.sourceRefType}: {m.sourceRefId}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {m.performedBy?.name || 'Operations Staff'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab 2: Exceptions */}
      {activeReport === 'exceptions' && (
        <Card title="Damage & Rewash Audit Register" subtitle="Inspection defects, tears, stains, and required rewash runs">
          {exceptions.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No damage or rewash events recorded.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-center">Rewash Required</th>
                    <th className="px-4 py-3 text-center">Damaged</th>
                    <th className="px-4 py-3">Reason Codes</th>
                    <th className="px-4 py-3">Inspector Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exceptions.map((e: any) => (
                    <tr key={e._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(e.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {e.clientId?.organizationName}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        {e.categoryId?.name}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-amber-600">
                        {e.quantityRewash}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-rose-600">
                        {e.quantityDamaged}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                        {e.reasonCodes?.join(', ') || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{e.notes || 'No notes'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab 3: Invoices */}
      {activeReport === 'invoices' && (
        <Card title="Financial Billing Summary" subtitle="Issued invoices, GST collection, and aging balances">
          {invoices.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No financial invoices issued yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                    <th className="px-4 py-3 text-right">GST (18%)</th>
                    <th className="px-4 py-3 text-right">Total (₹)</th>
                    <th className="px-4 py-3 text-right">Paid (₹)</th>
                    <th className="px-4 py-3 text-right">Balance Due</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv: any) => (
                    <tr key={inv._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {inv.clientId?.organizationName}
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
                      <td className="px-4 py-3 text-right text-emerald-600 font-semibold">
                        ₹{inv.paidAmount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-rose-600">
                        ₹{inv.balanceDue.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            inv.status === 'paid'
                              ? 'success'
                              : inv.status === 'partially_paid'
                              ? 'warning'
                              : 'info'
                          }
                          className="capitalize"
                        >
                          {inv.status.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
