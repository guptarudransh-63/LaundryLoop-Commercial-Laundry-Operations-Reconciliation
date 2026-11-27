import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Plus,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  XCircle,
  X,
  FileSpreadsheet,
  Layers,
  Search,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const QualityPage: React.FC = () => {
  const { user } = useAuth();
  const [inspections, setInspections] = useState<any[]>([]);
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'inspections' | 'exceptions'>('inspections');

  const [showInspectionModal, setShowInspectionModal] = useState(false);

  // Form State
  const [form, setForm] = useState({
    batchId: '',
    clientId: '',
    categoryId: '',
    quantityInspected: 100,
    quantityPassed: 96,
    quantityRewash: 2,
    quantityDamaged: 2,
    quantityMissing: 0,
    reasonCodes: ['oil_stain'],
    notes: '',
  });

  const sumOutcomes =
    form.quantityPassed + form.quantityRewash + form.quantityDamaged + form.quantityMissing;
  const isBalanced = sumOutcomes === form.quantityInspected;

  const loadData = async () => {
    try {
      const [inspData, excData, batchData, catData, cliData] = await Promise.all([
        api.get<any[]>('/qc/inspections'),
        api.get<any[]>('/qc/exceptions'),
        api.get<any[]>('/processing/batches'),
        api.get<any[]>('/intake/categories'),
        api.get<any[]>('/clients'),
      ]);
      setInspections(inspData || []);
      setExceptions(excData || []);
      setBatches(batchData || []);
      setCategories(catData || []);
      setClients(cliData || []);
    } catch (err) {
      console.error('Failed to load QC data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBatchSelect = async (batchId: string) => {
    setForm((prev) => ({ ...prev, batchId }));
    if (!batchId) return;
    try {
      const detail = await api.get<any>(`/processing/batches/${batchId}`);
      if (detail.allocations && detail.allocations.length > 0) {
        const alloc = detail.allocations[0];
        setForm((prev) => ({
          ...prev,
          clientId: alloc.clientId?._id || alloc.clientId,
          categoryId: alloc.categoryId?._id || alloc.categoryId,
          quantityInspected: alloc.quantity,
          quantityPassed: alloc.quantity,
          quantityRewash: 0,
          quantityDamaged: 0,
          quantityMissing: 0,
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRecordInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced) {
      alert(`Mathematical error: Sum of outcomes (${sumOutcomes}) must equal quantity inspected (${form.quantityInspected})!`);
      return;
    }
    try {
      await api.post('/qc/inspections', form);
      setShowInspectionModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error recording inspection');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Quality Control & Damage Tracking
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Audited inspection outcomes, non-duplicating rewash loops, and documented damage exceptions
          </p>
        </div>
        <Button size="sm" onClick={() => setShowInspectionModal(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Record Inspection
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('inspections')}
          className={`pb-2.5 px-1 border-b-2 transition-colors ${
            activeTab === 'inspections'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Inspection Records ({inspections.length})
        </button>
        <button
          onClick={() => setActiveTab('exceptions')}
          className={`pb-2.5 px-1 border-b-2 transition-colors ${
            activeTab === 'exceptions'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Documented Damage & Loss Exceptions ({exceptions.length})
        </button>
      </div>

      {/* Tab 1: Inspections */}
      {activeTab === 'inspections' && (
        <Card title="Inspection Register" subtitle="Verified batch quality audits with mathematical conservation">
          {inspections.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No quality inspections recorded yet. Click &quot;Record Inspection&quot; to inspect completed batches.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Batch Number</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-center">Inspected</th>
                    <th className="px-4 py-3 text-center">Passed</th>
                    <th className="px-4 py-3 text-center">Rewash</th>
                    <th className="px-4 py-3 text-center">Damaged</th>
                    <th className="px-4 py-3 text-center">Missing</th>
                    <th className="px-4 py-3">Inspector</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inspections.map((i) => (
                    <tr key={i._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                        {i.batchId?.batchNumber || 'Batch'}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {i.clientId?.organizationName || 'Client'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        {i.categoryId?.name || 'Category'}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900 bg-slate-50/50">
                        {i.quantityInspected}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-emerald-600 bg-emerald-50/30">
                        {i.quantityPassed}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-amber-600 bg-amber-50/30">
                        {i.quantityRewash}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-rose-600 bg-rose-50/30">
                        {i.quantityDamaged}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-500">
                        {i.quantityMissing}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {i.inspectorStaffId?.name || 'QC Staff'}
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
      {activeTab === 'exceptions' && (
        <Card title="Damage & Loss Exception Register" subtitle="Formally recorded physical losses and damages">
          {exceptions.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No damage or loss exceptions recorded. Zero physical discrepancies detected.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Exception Type</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Item Category</th>
                    <th className="px-4 py-3 text-center">Quantity</th>
                    <th className="px-4 py-3">Reason & Root Cause</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Reported By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exceptions.map((exc) => (
                    <tr key={exc._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold capitalize">
                        <Badge variant={exc.exceptionType === 'damaged' ? 'danger' : 'warning'}>
                          {exc.exceptionType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {exc.clientId?.organizationName}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        {exc.categoryId?.name}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-rose-600">
                        {exc.quantity}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{exc.reason}</td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral" className="uppercase text-[10px]">
                          {exc.resolutionStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{exc.reportedBy?.name || 'Staff'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Record Inspection Modal */}
      {showInspectionModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Record Quality Inspection</h3>
              <button onClick={() => setShowInspectionModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordInspection} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select Processing Batch *</label>
                <select
                  required
                  value={form.batchId}
                  onChange={(e) => handleBatchSelect(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="">-- Choose Batch --</option>
                  {batches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.batchNumber} ({b.processingMethod}) - {b.totalQuantity} items [{b.status}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Client Organization *</label>
                  <select
                    required
                    value={form.clientId}
                    onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="">-- Select Client --</option>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.organizationName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Garment Category *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Total Inspected Quantity *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.quantityInspected}
                  onChange={(e) => setForm({ ...form, quantityInspected: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900 bg-slate-50"
                />
              </div>

              {/* Categorical Outcomes Grid */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-semibold text-slate-700">Outcome Distribution:</div>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-emerald-700">Passed (Ready)</label>
                    <input
                      type="number"
                      min={0}
                      value={form.quantityPassed}
                      onChange={(e) => setForm({ ...form, quantityPassed: Number(e.target.value) })}
                      className="w-full px-2 py-1 border border-emerald-300 bg-white rounded font-bold text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-amber-700">Rewash Req.</label>
                    <input
                      type="number"
                      min={0}
                      value={form.quantityRewash}
                      onChange={(e) => setForm({ ...form, quantityRewash: Number(e.target.value) })}
                      className="w-full px-2 py-1 border border-amber-300 bg-white rounded font-bold text-amber-700"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-rose-700">Damaged</label>
                    <input
                      type="number"
                      min={0}
                      value={form.quantityDamaged}
                      onChange={(e) => setForm({ ...form, quantityDamaged: Number(e.target.value) })}
                      className="w-full px-2 py-1 border border-rose-300 bg-white rounded font-bold text-rose-700"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700">Missing</label>
                    <input
                      type="number"
                      min={0}
                      value={form.quantityMissing}
                      onChange={(e) => setForm({ ...form, quantityMissing: Number(e.target.value) })}
                      className="w-full px-2 py-1 border border-slate-300 bg-white rounded font-bold text-slate-700"
                    />
                  </div>
                </div>

                {/* Mathematical Balance Validation Check */}
                <div
                  className={`p-2 rounded-lg text-xs font-semibold flex items-center justify-between ${
                    isBalanced
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  <div className="flex items-center space-x-1.5">
                    {isBalanced ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>
                      Sum: {sumOutcomes} / Inspected: {form.quantityInspected}
                    </span>
                  </div>
                  <span>{isBalanced ? 'Mathematically Balanced' : 'Variance Detected!'}</span>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Reason / Defects Detected</label>
                <input
                  type="text"
                  placeholder="e.g. oil_stain, hem_torn"
                  value={form.reasonCodes.join(', ')}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      reasonCodes: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowInspectionModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!isBalanced}>
                  Save Inspection & Log Movements
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
