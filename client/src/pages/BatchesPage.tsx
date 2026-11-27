import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Plus,
  Play,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  Pause,
  AlertTriangle,
  X,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const BatchesPage: React.FC = () => {
  const { user } = useAuth();
  const [batches, setBatches] = useState<any[]>([]);
  const [bags, setBags] = useState<any[]>([]);
  const [intakeCounts, setIntakeCounts] = useState<any[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<any | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAllocateModal, setShowAllocateModal] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    processingMethod: 'standard_wash',
    equipmentReference: 'Commercial Washer #1',
    isRewashBatch: false,
    notes: '',
  });

  const [allocateForm, setAllocateForm] = useState({
    intakeCountId: '',
    quantity: 100,
    isRewash: false,
  });

  const loadBatches = async () => {
    try {
      const data = await api.get<any[]>('/processing/batches');
      setBatches(data || []);
    } catch (err) {
      console.error('Failed to load batches:', err);
    }
  };

  const loadAvailableIntakeCounts = async () => {
    try {
      const colData = await api.get<any[]>('/intake/collections');
      const allCounts: any[] = [];
      for (const col of colData || []) {
        const detail = await api.get<any>(`/intake/collections/${col._id}`);
        if (detail.counts) {
          for (const c of detail.counts) {
            allCounts.push({
              ...c,
              collectionNumber: col.collectionNumber,
              clientName: col.clientId?.organizationName,
            });
          }
        }
      }
      setIntakeCounts(allCounts);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadBatches();
    loadAvailableIntakeCounts();
  }, []);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/processing/batches', createForm);
      setShowCreateModal(false);
      loadBatches();
    } catch (err: any) {
      alert(err.message || 'Error creating batch');
    }
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch) return;
    try {
      await api.post(`/processing/batches/${selectedBatch._id}/allocate`, allocateForm);
      setShowAllocateModal(false);
      loadBatches();
      loadAvailableIntakeCounts();
    } catch (err: any) {
      alert(err.message || 'Error allocating items to batch');
    }
  };

  const handleTransition = async (batchId: string, nextStatus: string) => {
    try {
      await api.patch(`/processing/batches/${batchId}/status`, { nextStatus });
      loadBatches();
    } catch (err: any) {
      alert(err.message || 'Failed status transition');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'created':
        return <Badge variant="neutral">CREATED</Badge>;
      case 'awaiting_processing':
        return <Badge variant="default">AWAITING WASH</Badge>;
      case 'washing':
        return <Badge variant="info">WASHING</Badge>;
      case 'drying':
        return <Badge variant="warning">DRYING</Badge>;
      case 'finishing':
        return <Badge variant="warning">FINISHING</Badge>;
      case 'awaiting_qc':
        return <Badge variant="info">AWAITING QC</Badge>;
      case 'completed':
        return <Badge variant="success">COMPLETED</Badge>;
      case 'on_hold':
        return <Badge variant="danger">ON HOLD</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getNextAction = (batch: any) => {
    switch (batch.status) {
      case 'created':
      case 'awaiting_processing':
        return (
          <Button
            size="sm"
            onClick={() => handleTransition(batch._id, 'washing')}
            disabled={batch.totalQuantity === 0}
          >
            <Play className="w-3.5 h-3.5 mr-1" />
            Start Washing
          </Button>
        );
      case 'washing':
        return (
          <Button size="sm" variant="outline" onClick={() => handleTransition(batch._id, 'drying')}>
            Move to Drying
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        );
      case 'drying':
        return (
          <Button size="sm" variant="outline" onClick={() => handleTransition(batch._id, 'finishing')}>
            Move to Finishing
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        );
      case 'finishing':
        return (
          <Button size="sm" variant="secondary" onClick={() => handleTransition(batch._id, 'awaiting_qc')}>
            Send to Quality Control
            <ShieldCheck className="w-3.5 h-3.5 ml-1" />
          </Button>
        );
      case 'awaiting_qc':
        return <span className="text-[11px] font-semibold text-sky-600">Pending QC Inspection</span>;
      case 'completed':
        return <span className="text-[11px] font-semibold text-emerald-600 flex items-center"><CheckCircle className="w-3.5 h-3.5 mr-1" /> Completed</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Processing & Washing Batches
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Washing machine assignment, wash cycle state machine, and provenance allocation tracking
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Create Wash Batch
        </Button>
      </div>

      {/* Batches Table */}
      <Card title="Active Processing Batches" subtitle={`Showing ${batches.length} operational batches`}>
        {batches.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No active batches. Click &quot;Create Wash Batch&quot; to begin processing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Batch Number</th>
                  <th className="px-4 py-3">Method & Machine</th>
                  <th className="px-4 py-3">Allocated Items</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Workflow Transition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                      {b.batchNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 capitalize">
                        {b.processingMethod.replace(/_/g, ' ')}
                      </div>
                      <div className="text-[11px] text-slate-400">{b.equipmentReference}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-slate-900 text-sm">{b.totalQuantity}</span>
                      <span className="text-slate-400 text-[11px] ml-1">pieces</span>
                      {(b.status === 'created' || b.status === 'awaiting_processing') && (
                        <button
                          onClick={() => {
                            setSelectedBatch(b);
                            setShowAllocateModal(true);
                          }}
                          className="ml-3 text-brand-600 hover:text-brand-800 font-semibold underline text-[11px]"
                        >
                          + Allocate Items
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {b.isRewashBatch ? (
                        <Badge variant="warning">REWASH BATCH</Badge>
                      ) : (
                        <Badge variant="neutral">STANDARD WASH</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(b.status)}</td>
                    <td className="px-4 py-3 text-right">{getNextAction(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create Batch Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Create Processing Batch</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Processing Method *</label>
                <select
                  value={createForm.processingMethod}
                  onChange={(e) => setCreateForm({ ...createForm, processingMethod: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="standard_wash">Standard Wash (60°C)</option>
                  <option value="heavy_wash">Heavy Wash / Stain Treatment</option>
                  <option value="delicates">Delicates / Gentle Cycle</option>
                  <option value="sanitization">Thermal Sanitization (Hospital Bedding)</option>
                  <option value="dry_clean">Dry Cleaning</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Equipment / Machine Reference *</label>
                <input
                  type="text"
                  required
                  value={createForm.equipmentReference}
                  onChange={(e) => setCreateForm({ ...createForm, equipmentReference: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  placeholder="e.g. Primus 55kg Washer #2"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="rewashCheck"
                  checked={createForm.isRewashBatch}
                  onChange={(e) => setCreateForm({ ...createForm, isRewashBatch: e.target.checked })}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <label htmlFor="rewashCheck" className="text-slate-700 font-medium">
                  This is a designated Rewash batch for stained items
                </label>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Initialize Batch</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Allocate Items Modal */}
      {showAllocateModal && selectedBatch && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Allocate Items to Batch</h3>
                <span className="text-xs text-brand-600 font-mono">Batch: {selectedBatch.batchNumber}</span>
              </div>
              <button onClick={() => setShowAllocateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAllocate} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select Available Intake Count *</label>
                <select
                  required
                  value={allocateForm.intakeCountId}
                  onChange={(e) => {
                    const count = intakeCounts.find((c) => c._id === e.target.value);
                    const avail = count ? count.countedQuantity - count.allocatedToBatchQuantity : 0;
                    setAllocateForm({
                      ...allocateForm,
                      intakeCountId: e.target.value,
                      quantity: avail > 0 ? avail : 0,
                    });
                  }}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="">-- Choose Intake Batch --</option>
                  {intakeCounts.map((c) => {
                    const avail = c.countedQuantity - c.allocatedToBatchQuantity;
                    return (
                      <option key={c._id} value={c._id} disabled={avail <= 0}>
                        {c.clientName} | {c.categoryId?.name} | Available: {avail} / {c.countedQuantity}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Quantity to Allocate *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={allocateForm.quantity}
                  onChange={(e) => setAllocateForm({ ...allocateForm, quantity: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Cannot exceed unallocated available inventory.
                </span>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowAllocateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Confirm Provenance Allocation</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
