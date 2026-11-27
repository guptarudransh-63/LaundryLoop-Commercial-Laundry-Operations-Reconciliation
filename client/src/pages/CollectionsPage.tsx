import React, { useState, useEffect } from 'react';
import {
  PackageCheck,
  Plus,
  QrCode,
  Tag,
  Printer,
  Edit3,
  Calendar,
  Layers,
  CheckCircle2,
  AlertCircle,
  X,
  Building2,
  Clock,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const CollectionsPage: React.FC = () => {
  const { user } = useAuth();
  const [collections, setCollections] = useState<any[]>([]);
  const [bags, setBags] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'collections' | 'bags'>('collections');

  // Modals
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [showBagModal, setShowBagModal] = useState(false);
  const [showCountModal, setShowCountModal] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState<any | null>(null);

  // Selected State
  const [selectedBag, setSelectedBag] = useState<any | null>(null);
  const [selectedCount, setSelectedCount] = useState<any | null>(null);

  // Form States
  const [colForm, setColForm] = useState({
    clientId: '',
    locationId: '',
    expectedBagCount: 5,
    vehicleReference: '',
    notes: '',
  });

  const [bagForm, setBagForm] = useState({
    collectionId: '',
    bagType: 'standard_canvas',
    sealTagNumber: '',
    notes: '',
  });

  const [countForm, setCountForm] = useState({
    categoryId: '',
    expectedQuantity: 100,
    countedQuantity: 100,
    countMethod: 'manual' as 'manual' | 'barcode' | 'weight_derived',
    notes: '',
  });

  const [adjustForm, setAdjustForm] = useState({
    newQuantity: 100,
    reason: '',
  });

  const loadData = async () => {
    try {
      const [colData, bagData, catData, cliData] = await Promise.all([
        api.get<any[]>('/intake/collections'),
        api.get<any[]>('/intake/bags'),
        api.get<any[]>('/intake/categories'),
        api.get<any[]>('/clients'),
      ]);
      setCollections(colData || []);
      setBags(bagData || []);
      setCategories(catData || []);
      setClients(cliData || []);
    } catch (err) {
      console.error('Failed to load intake data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClientSelectForCol = async (clientId: string) => {
    setColForm({ ...colForm, clientId, locationId: '' });
    if (!clientId) return;
    try {
      const locData = await api.get<any[]>(`/clients/${clientId}/locations`);
      setLocations(locData || []);
      if (locData && locData.length > 0) {
        setColForm((prev) => ({ ...prev, locationId: locData[0]._id }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/intake/collections', colForm);
      setShowCollectionModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error creating collection');
    }
  };

  const handleRegisterBag = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/intake/bags', bagForm);
      setShowBagModal(false);
      loadData();
      setShowPrintModal(res); // directly offer printable tag
    } catch (err: any) {
      alert(err.message || 'Error registering bag');
    }
  };

  const handleRecordCount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBag) return;
    try {
      await api.post('/intake/counts', {
        ...countForm,
        bagId: selectedBag._id,
      });
      setShowCountModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error recording item count');
    }
  };

  const handleAdjustCount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCount) return;
    try {
      await api.patch(`/intake/counts/${selectedCount._id}/adjust`, adjustForm);
      setShowAdjustModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error adjusting count');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Collections & Bag Tracking
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pickups from client premises, scannable bag tagging, and audited category item counting
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button size="sm" variant="outline" onClick={() => setShowBagModal(true)}>
            <Tag className="w-4 h-4 mr-1.5 text-brand-600" />
            Register Bag
          </Button>
          <Button size="sm" onClick={() => setShowCollectionModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            New Collection Pickup
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 space-x-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('collections')}
          className={`pb-2.5 px-1 border-b-2 transition-colors ${
            activeTab === 'collections'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Collections ({collections.length})
        </button>
        <button
          onClick={() => setActiveTab('bags')}
          className={`pb-2.5 px-1 border-b-2 transition-colors ${
            activeTab === 'bags'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Registered Bags & Item Counts ({bags.length})
        </button>
      </div>

      {/* Tab 1: Collections Table */}
      {activeTab === 'collections' && (
        <Card title="Collections Queue" subtitle="Pickups across institutions and hostel locations">
          {collections.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No collections recorded yet. Click &quot;New Collection Pickup&quot; to begin intake.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Collection #</th>
                    <th className="px-4 py-3">Client & Location</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Bags (Expected / Actual)</th>
                    <th className="px-4 py-3">Vehicle</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {collections.map((col) => (
                    <tr key={col._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                        {col.collectionNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {col.clientId?.organizationName || 'Client'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {col.locationId?.locationName || 'Main'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(col.collectionDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800">{col.expectedBagCount}</span> expected /{' '}
                        <span className="font-bold text-brand-600">{col.actualBagCount}</span> registered
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {col.vehicleReference || 'Standard Pickup'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            col.status === 'completed'
                              ? 'success'
                              : col.status === 'received_at_facility'
                              ? 'info'
                              : 'neutral'
                          }
                          className="capitalize"
                        >
                          {col.status.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => {
                            setBagForm({ ...bagForm, collectionId: col._id });
                            setShowBagModal(true);
                          }}
                          className="px-2.5 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 rounded"
                        >
                          + Add Bag
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab 2: Bags Table */}
      {activeTab === 'bags' && (
        <Card title="Bags & Counting Hub" subtitle="Unique barcode tags and verified items">
          {bags.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No bags registered yet. Register a bag from a collection to start counting items.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Bag Code</th>
                    <th className="px-4 py-3">Collection</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Bag Type & Seal</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bags.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-bold text-brand-700 font-mono">
                        {b.bagCode}
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-mono">
                        {b.collectionId?.collectionNumber || 'N/A'}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {b.clientId?.organizationName || 'Client'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize">{b.bagType.replace(/_/g, ' ')}</span>
                        {b.sealTagNumber && (
                          <span className="block text-[10px] text-slate-400 font-mono">
                            Seal: {b.sealTagNumber}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={b.status === 'in_batch' ? 'info' : b.status === 'sorted' ? 'success' : 'default'}
                          className="capitalize"
                        >
                          {b.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <button
                          onClick={() => setShowPrintModal(b)}
                          className="px-2 py-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded"
                          title="Print Bag Label"
                        >
                          <Printer className="w-3.5 h-3.5 inline" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedBag(b);
                            setShowCountModal(true);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 rounded"
                        >
                          + Count Items
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Printable Bag Label Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 text-center space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Printable Bag Label
              </span>
              <button onClick={() => setShowPrintModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border-2 border-dashed border-slate-300 p-6 rounded-xl bg-slate-50 flex flex-col items-center">
              <div className="text-[10px] font-bold text-brand-600 uppercase tracking-widest">
                LaundryLoop Operations
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1 tracking-tight">
                {showPrintModal.bagCode}
              </div>
              <div className="w-28 h-28 bg-white border border-slate-300 rounded-lg p-2 my-3 flex items-center justify-center shadow-xs">
                <QrCode className="w-20 h-20 text-slate-800" />
              </div>
              <div className="text-xs font-semibold text-slate-700">
                {showPrintModal.clientId?.organizationName || 'Hostel / Client'}
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                Type: {showPrintModal.bagType} {showPrintModal.sealTagNumber ? `| Seal #${showPrintModal.sealTagNumber}` : ''}
              </div>
            </div>

            <div className="flex space-x-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowPrintModal(null)}>
                Close
              </Button>
              <Button className="flex-1" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-1.5" />
                Print Label
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* New Collection Modal */}
      {showCollectionModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Schedule Collection Pickup</h3>
              <button onClick={() => setShowCollectionModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCollection} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select Client Organization *</label>
                <select
                  required
                  value={colForm.clientId}
                  onChange={(e) => handleClientSelectForCol(e.target.value)}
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

              <div>
                <label className="block font-medium text-slate-700 mb-1">Pickup Location / Hostel Block *</label>
                <select
                  required
                  value={colForm.locationId}
                  onChange={(e) => setColForm({ ...colForm, locationId: e.target.value })}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Expected Bag Count *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={colForm.expectedBagCount}
                    onChange={(e) => setColForm({ ...colForm, expectedBagCount: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Vehicle Reference</label>
                  <input
                    type="text"
                    value={colForm.vehicleReference}
                    onChange={(e) => setColForm({ ...colForm, vehicleReference: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="Van DL-1A-9876"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowCollectionModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Pickup Record</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register Bag Modal */}
      {showBagModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Register Laundry Bag</h3>
              <button onClick={() => setShowBagModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterBag} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Associated Collection Pickup *</label>
                <select
                  required
                  value={bagForm.collectionId}
                  onChange={(e) => setBagForm({ ...bagForm, collectionId: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="">-- Choose Collection --</option>
                  {collections.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.collectionNumber} - {c.clientId?.organizationName} ({c.locationId?.locationName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Bag Type</label>
                  <select
                    value={bagForm.bagType}
                    onChange={(e) => setBagForm({ ...bagForm, bagType: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="standard_canvas">Standard Canvas</option>
                    <option value="mesh_delicates">Mesh Delicates</option>
                    <option value="hospital_biohazard">Hospital Biohazard</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Seal / Tag Reference</label>
                  <input
                    type="text"
                    value={bagForm.sealTagNumber}
                    onChange={(e) => setBagForm({ ...bagForm, sealTagNumber: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg uppercase"
                    placeholder="SEAL-492"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowBagModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Register Bag & Generate QR</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Item Count Modal */}
      {showCountModal && selectedBag && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Item Quantities</h3>
                <span className="text-xs text-brand-600 font-mono">Bag: {selectedBag.bagCode}</span>
              </div>
              <button onClick={() => setShowCountModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordCount} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Garment / Item Category *</label>
                <select
                  required
                  value={countForm.categoryId}
                  onChange={(e) => setCountForm({ ...countForm, categoryId: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="">-- Select Category --</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name} ({cat.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Counted Quantity *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={countForm.countedQuantity}
                    onChange={(e) => setCountForm({ ...countForm, countedQuantity: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Expected Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={countForm.expectedQuantity}
                    onChange={(e) => setCountForm({ ...countForm, expectedQuantity: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Counting Method</label>
                <select
                  value={countForm.countMethod}
                  onChange={(e) => setCountForm({ ...countForm, countMethod: e.target.value as any })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                >
                  <option value="manual">Manual Piece Counting</option>
                  <option value="barcode">Barcode / Scanner Assisted</option>
                  <option value="weight_derived">Weight-Derived Calculation</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowCountModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Verify & Save to Ledger</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
