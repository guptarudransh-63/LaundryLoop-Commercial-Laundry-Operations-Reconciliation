import React, { useState, useEffect } from 'react';
import {
  Scale,
  Plus,
  FileDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Building2,
  X,
  ShieldAlert,
  ArrowRight,
  HelpCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const ReconciliationPage: React.FC = () => {
  const { user } = useAuth();
  const [statements, setStatements] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [selectedStatementDetail, setSelectedStatementDetail] = useState<any | null>(null);

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedItemForResolve, setSelectedItemForResolve] = useState<any | null>(null);

  // Forms
  const [genForm, setGenForm] = useState({
    clientId: '',
    periodStart: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    periodEnd: new Date().toISOString().split('T')[0],
    notes: 'Standard monthly operations reconciliation cycle',
  });

  const [resolveForm, setResolveForm] = useState({
    discrepancyType: 'shortage_in_transit',
    discrepancyQuantity: 2,
    authorizedAdjustmentQuantity: 2,
    resolutionReason: 'Client hostel confirmed receiving 488; 2 items unaccounted in transit. Laundry credited cost.',
    investigationNotes: 'Delivery trip investigated; vehicle inspection found no dropped bundles. Authorized credit issued.',
  });

  const loadData = async () => {
    try {
      const [stmtData, cliData] = await Promise.all([
        api.get<any[]>('/reconciliation'),
        api.get<any[]>('/clients'),
      ]);
      setStatements(stmtData || []);
      setClients(cliData || []);
    } catch (err) {
      console.error('Failed to load reconciliation data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await api.post<any>('/reconciliation/generate', genForm);
      setShowGenerateModal(false);
      loadData();
      if (result.statement) {
        handleViewDetail(result.statement._id);
      }
    } catch (err: any) {
      alert(err.message || 'Error generating reconciliation statement');
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const detail = await api.get<any>(`/reconciliation/${id}`);
      setSelectedStatementDetail(detail);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStatementDetail || !selectedItemForResolve) return;
    try {
      await api.post('/reconciliation/resolve', {
        ...resolveForm,
        statementId: selectedStatementDetail.statement._id,
        reconciliationItemId: selectedItemForResolve._id,
      });
      setShowResolveModal(false);
      handleViewDetail(selectedStatementDetail.statement._id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error recording resolution');
    }
  };

  const handleDownloadCsv = (statementId: string, statementNumber: string) => {
    const token = localStorage.getItem('laundryloop_token');
    const url = `/api/v1/reconciliation/${statementId}/export-csv`;
    
    // Fetch and trigger browser download
    fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.blob())
      .then((blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `Reconciliation_${statementNumber}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch((err) => console.error(err));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'matched':
      case 'resolved':
        return <Badge variant="success">RESOLVED / MATCHED</Badge>;
      case 'under_investigation':
      case 'disputed':
        return <Badge variant="danger">DISPUTED VARIANCE</Badge>;
      case 'mismatch':
        return <Badge variant="warning">QUANTITY MISMATCH</Badge>;
      case 'in_transit':
        return <Badge variant="info">IN TRANSIT</Badge>;
      case 'pending_dispatch':
        return <Badge variant="neutral">READY FOR DISPATCH</Badge>;
      case 'pending_rewash':
        return <Badge variant="warning">PENDING REWASH</Badge>;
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
            The Reconciliation Engine
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete lifecycle accounting: Intake → Batches → QC → Dispatches → Confirmations with zero double-counting
          </p>
        </div>
        {user?.role !== 'client' && (
          <Button size="sm" onClick={() => setShowGenerateModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Generate Statement
          </Button>
        )}
      </div>

      {/* Statements Table */}
      <Card title="Reconciliation Statements" subtitle={`Showing ${statements.length} audited statements`}>
        {statements.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No reconciliation statements generated yet. Click &quot;Generate Statement&quot; to execute mathematical reconciliation for a client.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Statement #</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3 text-center">Received</th>
                  <th className="px-4 py-3 text-center">QC Passed</th>
                  <th className="px-4 py-3 text-center">Dispatched</th>
                  <th className="px-4 py-3 text-center">Confirmed</th>
                  <th className="px-4 py-3 text-center">Disputed</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statements.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                      {s.statementNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {s.clientId?.organizationName || 'Client'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-[11px]">
                      {new Date(s.periodStart).toLocaleDateString()} - {new Date(s.periodEnd).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-900">
                      {s.summaryTotals.received}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-600">
                      {s.summaryTotals.passed}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-800">
                      {s.summaryTotals.dispatched}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-700">
                      {s.summaryTotals.confirmed}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.summaryTotals.disputed > 0 ? (
                        <span className="font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                          {s.summaryTotals.disputed}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(s.status)}</td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        onClick={() => handleDownloadCsv(s._id, s.statementNumber)}
                        className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded"
                        title="Export CSV"
                      >
                        <FileDown className="w-3.5 h-3.5 inline" />
                      </button>
                      <button
                        onClick={() => handleViewDetail(s._id)}
                        className="px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 rounded"
                      >
                        View Audit Matrix
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Expanded Statement Audit Matrix View */}
      {selectedStatementDetail && (
        <Card
          title={`Statement Breakdown: ${selectedStatementDetail.statement.statementNumber}`}
          subtitle={`Organization: ${selectedStatementDetail.statement.clientId?.organizationName} | Status: ${selectedStatementDetail.statement.status.toUpperCase()}`}
          action={
            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  handleDownloadCsv(
                    selectedStatementDetail.statement._id,
                    selectedStatementDetail.statement.statementNumber
                  )
                }
              >
                <FileDown className="w-3.5 h-3.5 mr-1" />
                Export CSV
              </Button>
              <button
                onClick={() => setSelectedStatementDetail(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 border border-slate-200 rounded-lg">
              <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200 uppercase text-[10px]">
                <tr>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5 text-center">1. Received</th>
                  <th className="px-3 py-2.5 text-center">2. In Batch</th>
                  <th className="px-3 py-2.5 text-center">3. Passed</th>
                  <th className="px-3 py-2.5 text-center">4. Rewash</th>
                  <th className="px-3 py-2.5 text-center">5. Damaged</th>
                  <th className="px-3 py-2.5 text-center">6. Eligible</th>
                  <th className="px-3 py-2.5 text-center">7. Dispatched</th>
                  <th className="px-3 py-2.5 text-center">8. Confirmed</th>
                  <th className="px-3 py-2.5 text-center">9. Disputed</th>
                  <th className="px-3 py-2.5">Outcome Status</th>
                  <th className="px-3 py-2.5 text-right">Investigation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedStatementDetail.items.map((item: any) => (
                  <tr key={item._id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-2.5 font-bold text-slate-900">
                      {item.categoryId?.name} ({item.categoryId?.code})
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-slate-900 bg-slate-50/50">
                      {item.receivedQty}
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-700">
                      {item.allocatedProcessingQty}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-emerald-600">
                      {item.passedQty}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-amber-600">
                      {item.rewashQty}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-rose-600">
                      {item.damagedQty}
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-700">
                      {item.eligibleDispatchQty}
                    </td>
                    <td className="px-3 py-2.5 text-center font-semibold text-slate-900">
                      {item.dispatchedQty}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-emerald-700 bg-emerald-50/30">
                      {item.clientConfirmedQty}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-rose-600 bg-rose-50/30">
                      {item.disputedQty}
                    </td>
                    <td className="px-3 py-2.5">{getStatusBadge(item.status)}</td>
                    <td className="px-3 py-2.5 text-right">
                      {item.disputedQty > 0 && item.status !== 'resolved' && user?.role !== 'client' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setSelectedItemForResolve(item);
                            setResolveForm((prev) => ({
                              ...prev,
                              discrepancyQuantity: item.disputedQty,
                              authorizedAdjustmentQuantity: item.disputedQty,
                            }));
                            setShowResolveModal(true);
                          }}
                        >
                          Resolve Discrepancy
                        </Button>
                      )}
                      {item.status === 'resolved' && (
                        <span className="text-[11px] font-semibold text-emerald-600 flex items-center justify-end">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Settled
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Recorded Resolutions Trail */}
          {selectedStatementDetail.resolutions && selectedStatementDetail.resolutions.length > 0 && (
            <div className="mt-6 pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Authorized Investigation & Resolution History</span>
              </h4>
              <div className="space-y-2">
                {selectedStatementDetail.resolutions.map((res: any) => (
                  <div
                    key={res._id}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 capitalize">
                        {res.discrepancyType.replace(/_/g, ' ')}
                      </span>
                      <span className="ml-2 font-bold text-rose-600">
                        Discrepancy: {res.discrepancyQuantity} pcs
                      </span>
                      <div className="text-slate-600 mt-0.5">{res.resolutionReason}</div>
                      <div className="text-slate-400 text-[10px] mt-0.5">
                        Adjusted: {res.authorizedAdjustmentQuantity} pcs | By: {res.resolvedBy?.name || 'Staff'} on{' '}
                        {new Date(res.resolvedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <Badge variant="success">RESOLVED & RECORDED</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Generate Statement Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Run Reconciliation Engine</h3>
              <button onClick={() => setShowGenerateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerate} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select Client *</label>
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
                  <label className="block font-medium text-slate-700 mb-1">Period Start *</label>
                  <input
                    type="date"
                    required
                    value={genForm.periodStart}
                    onChange={(e) => setGenForm({ ...genForm, periodStart: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Period End *</label>
                  <input
                    type="date"
                    required
                    value={genForm.periodEnd}
                    onChange={(e) => setGenForm({ ...genForm, periodEnd: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Audit Notes</label>
                <input
                  type="text"
                  value={genForm.notes}
                  onChange={(e) => setGenForm({ ...genForm, notes: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowGenerateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Compute & Save Statement</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Discrepancy Modal */}
      {showResolveModal && selectedItemForResolve && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Resolve Delivery Discrepancy</h3>
                <span className="text-xs text-rose-600 font-semibold">
                  Discrepancy: {selectedItemForResolve.disputedQty} {selectedItemForResolve.categoryId?.name}
                </span>
              </div>
              <button onClick={() => setShowResolveModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResolve} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Root Cause Category *</label>
                  <select
                    value={resolveForm.discrepancyType}
                    onChange={(e) => setResolveForm({ ...resolveForm, discrepancyType: e.target.value as any })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="shortage_in_transit">Shortage In Transit</option>
                    <option value="damaged_in_transit">Damaged In Transit</option>
                    <option value="processing_loss">Processing Loss</option>
                    <option value="counting_error">Initial Counting Error</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Authorized Adjustment Qty *</label>
                  <input
                    type="number"
                    required
                    value={resolveForm.authorizedAdjustmentQuantity}
                    onChange={(e) =>
                      setResolveForm({
                        ...resolveForm,
                        authorizedAdjustmentQuantity: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Resolution Explanation *</label>
                <textarea
                  rows={2}
                  required
                  value={resolveForm.resolutionReason}
                  onChange={(e) => setResolveForm({ ...resolveForm, resolutionReason: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Investigation Notes</label>
                <textarea
                  rows={2}
                  value={resolveForm.investigationNotes}
                  onChange={(e) => setResolveForm({ ...resolveForm, investigationNotes: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowResolveModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Commit Resolution & Update Ledger
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
