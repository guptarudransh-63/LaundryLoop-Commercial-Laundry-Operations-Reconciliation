import React, { useState, useEffect } from 'react';
import {
  Truck,
  Plus,
  Send,
  CheckCircle2,
  AlertTriangle,
  Clock,
  X,
  Package,
  Building2,
  FileCheck,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const DispatchesPage: React.FC = () => {
  const { user } = useAuth();
  const [dispatches, setDispatches] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedDispatch, setSelectedDispatch] = useState<any | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Forms
  const [createForm, setCreateForm] = useState({
    clientId: '',
    locationId: '',
    vehicleReference: '',
    deliveryNotes: '',
  });

  const [itemForm, setItemForm] = useState({
    categoryId: '',
    quantity: 100,
    notes: '',
  });

  const [confirmForm, setConfirmForm] = useState({
    receiverName: 'Mr. Sharma (Hostel Warden)',
    receiverRole: 'Hostel Facility Warden',
    itemsReceivedAccepted: 488,
    itemsMissing: 2,
    itemsDamaged: 0,
    notes: 'Shortage of 2 pillow covers noted upon intake inspection at hostel gate.',
  });

  const loadData = async () => {
    try {
      const [dispData, cliData, catData] = await Promise.all([
        api.get<any[]>('/dispatches'),
        api.get<any[]>('/clients'),
        api.get<any[]>('/intake/categories'),
      ]);
      setDispatches(dispData || []);
      setClients(cliData || []);
      setCategories(catData || []);
    } catch (err) {
      console.error('Failed to load dispatch data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClientSelect = async (clientId: string) => {
    setCreateForm({ ...createForm, clientId, locationId: '' });
    if (!clientId) return;
    try {
      const locData = await api.get<any[]>(`/clients/${clientId}/locations`);
      setLocations(locData || []);
      if (locData && locData.length > 0) {
        setCreateForm((prev) => ({ ...prev, locationId: locData[0]._id }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/dispatches', createForm);
      setShowCreateModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error creating dispatch order');
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispatch) return;
    try {
      await api.post(`/dispatches/${selectedDispatch._id}/items`, itemForm);
      setShowAddItemModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error adding item to dispatch');
    }
  };

  const handleDepart = async (dispatchId: string) => {
    try {
      await api.patch(`/dispatches/${dispatchId}/depart`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error marking departed');
    }
  };

  const handleConfirmDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispatch) return;
    try {
      await api.post(`/dispatches/${selectedDispatch._id}/confirm`, confirmForm);
      setShowConfirmModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error recording delivery confirmation');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'preparing':
        return <Badge variant="neutral">PREPARING</Badge>;
      case 'ready_for_dispatch':
        return <Badge variant="info">READY TO SHIP</Badge>;
      case 'dispatched':
        return <Badge variant="warning">IN TRANSIT</Badge>;
      case 'delivered':
        return <Badge variant="success">FULLY DELIVERED</Badge>;
      case 'delivery_disputed':
        return <Badge variant="danger">DISPUTED RECEIPT</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Dispatch & Delivery Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Outgoing shipments, vehicle tracking, and decoupled client receipt confirmations
          </p>
        </div>
        {user?.role !== 'client' && (
          <Button size="sm" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Create Outgoing Dispatch
          </Button>
        )}
      </div>

      {/* Dispatches Table */}
      <Card title="Dispatch Register" subtitle={`Showing ${dispatches.length} shipment orders`}>
        {dispatches.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No dispatches created yet. Click &quot;Create Outgoing Dispatch&quot; to prepare a delivery trip.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Dispatch #</th>
                  <th className="px-4 py-3">Client & Location</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Delivery Status</th>
                  <th className="px-4 py-3">Client Receipt</th>
                  <th className="px-4 py-3 text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dispatches.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                      {d.dispatchNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {d.clientId?.organizationName || 'Client'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {d.locationId?.locationName || 'Main'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-slate-900 text-sm">{d.totalQuantity}</span>
                      <span className="text-slate-400 text-[11px] ml-1">pieces</span>
                      {(d.status === 'preparing' || d.status === 'ready_for_dispatch') &&
                        user?.role !== 'client' && (
                          <button
                            onClick={() => {
                              setSelectedDispatch(d);
                              setShowAddItemModal(true);
                            }}
                            className="ml-3 text-brand-600 hover:text-brand-800 font-semibold underline text-[11px]"
                          >
                            + Add Items
                          </button>
                        )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {d.vehicleReference || 'Standard Delivery'}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(d.status)}</td>
                    <td className="px-4 py-3">
                      {d.confirmation ? (
                        <div className="text-[11px] leading-tight">
                          <span className="font-semibold text-slate-900 block">
                            Accepted: {d.confirmation.itemsReceivedAccepted} / {d.confirmation.itemsSent}
                          </span>
                          {d.confirmation.disputedQuantity > 0 ? (
                            <span className="text-rose-600 font-bold">
                              Missing: {d.confirmation.disputedQuantity} (Disputed)
                            </span>
                          ) : (
                            <span className="text-emerald-600 font-medium">100% Confirmed</span>
                          )}
                          <span className="text-slate-400 block text-[10px]">
                            By {d.confirmation.receiverName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">Awaiting Confirmation</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      {d.status === 'ready_for_dispatch' && user?.role !== 'client' && (
                        <Button size="sm" onClick={() => handleDepart(d._id)}>
                          <Send className="w-3.5 h-3.5 mr-1" />
                          Mark Dispatched
                        </Button>
                      )}
                      {d.status === 'dispatched' && !d.confirmation && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setSelectedDispatch(d);
                            setConfirmForm((prev) => ({
                              ...prev,
                              itemsReceivedAccepted: d.totalQuantity,
                              itemsMissing: 0,
                            }));
                            setShowConfirmModal(true);
                          }}
                        >
                          <FileCheck className="w-3.5 h-3.5 mr-1" />
                          Confirm Receipt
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

      {/* Create Dispatch Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Create Outgoing Dispatch</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDispatch} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Destination Client *</label>
                <select
                  required
                  value={createForm.clientId}
                  onChange={(e) => handleClientSelect(e.target.value)}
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
                <label className="block font-medium text-slate-700 mb-1">Delivery Endpoint Location *</label>
                <select
                  required
                  value={createForm.locationId}
                  onChange={(e) => setCreateForm({ ...createForm, locationId: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="">-- Choose Location --</option>
                  {locations.map((loc) => (
                    <option key={loc._id} value={loc._id}>
                      {loc.locationName} ({loc.address})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Vehicle / Driver Reference</label>
                <input
                  type="text"
                  placeholder="e.g. Delivery Van DL-2C-1122"
                  value={createForm.vehicleReference}
                  onChange={(e) => setCreateForm({ ...createForm, vehicleReference: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Dispatch Order</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Items to Dispatch Modal */}
      {showAddItemModal && selectedDispatch && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Items to Dispatch</h3>
                <span className="text-xs text-brand-600 font-mono">
                  Dispatch: {selectedDispatch.dispatchNumber}
                </span>
              </div>
              <button onClick={() => setShowAddItemModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Item Category *</label>
                <select
                  required
                  value={itemForm.categoryId}
                  onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="">-- Choose Category --</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name} ({cat.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Quantity to Dispatch *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={itemForm.quantity}
                  onChange={(e) => setItemForm({ ...itemForm, quantity: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Must not exceed quantity passed in QC minus previously dispatched.
                </span>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowAddItemModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Allocate & Add</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client Receipt Confirmation Modal */}
      {showConfirmModal && selectedDispatch && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Client Delivery Receipt Confirmation
                </h3>
                <span className="text-xs text-brand-600 font-mono">
                  Shipment: {selectedDispatch.dispatchNumber} ({selectedDispatch.totalQuantity} items sent)
                </span>
              </div>
              <button onClick={() => setShowConfirmModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmDelivery} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Receiver Name *</label>
                  <input
                    type="text"
                    required
                    value={confirmForm.receiverName}
                    onChange={(e) => setConfirmForm({ ...confirmForm, receiverName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Receiver Role *</label>
                  <input
                    type="text"
                    required
                    value={confirmForm.receiverRole}
                    onChange={(e) => setConfirmForm({ ...confirmForm, receiverRole: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-semibold text-slate-700">Receipt Breakdown:</div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-emerald-700">Received & Accepted *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={confirmForm.itemsReceivedAccepted}
                      onChange={(e) => {
                        const acc = Number(e.target.value);
                        setConfirmForm({
                          ...confirmForm,
                          itemsReceivedAccepted: acc,
                          itemsMissing: Math.max(0, selectedDispatch.totalQuantity - acc),
                        });
                      }}
                      className="w-full px-2 py-1 border border-emerald-300 bg-white rounded font-bold text-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-rose-700">Missing / Shortage</label>
                    <input
                      type="number"
                      min={0}
                      value={confirmForm.itemsMissing}
                      onChange={(e) => setConfirmForm({ ...confirmForm, itemsMissing: Number(e.target.value) })}
                      className="w-full px-2 py-1 border border-rose-300 bg-white rounded font-bold text-rose-700"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-amber-700">Damaged on Receipt</label>
                    <input
                      type="number"
                      min={0}
                      value={confirmForm.itemsDamaged}
                      onChange={(e) => setConfirmForm({ ...confirmForm, itemsDamaged: Number(e.target.value) })}
                      className="w-full px-2 py-1 border border-amber-300 bg-white rounded font-bold text-amber-700"
                    />
                  </div>
                </div>

                {confirmForm.itemsMissing > 0 && (
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center space-x-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Shortage of {confirmForm.itemsMissing} items will be recorded as an open disputed variance in reconciliation.
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Receipt Notes</label>
                <textarea
                  rows={2}
                  value={confirmForm.notes}
                  onChange={(e) => setConfirmForm({ ...confirmForm, notes: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowConfirmModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Sign Off Delivery Receipt</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
