import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  MapPin,
  Mail,
  Phone,
  FileText,
  Shield,
  CheckCircle,
  Archive,
  Eye,
  X,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export interface ClientItem {
  _id: string;
  organizationName: string;
  clientCode: string;
  organizationType: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  billingAddress?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  gstin?: string;
  billingFrequency: string;
  paymentTermsDays: number;
  status: 'active' | 'inactive' | 'archived';
  createdAt: string;
}

export const ClientsPage: React.FC = () => {
  const { user } = useAuth();
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientItem | null>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [newLocationName, setNewLocationName] = useState('');
  const [newLocationAddress, setNewLocationAddress] = useState('');

  const [formData, setFormData] = useState({
    organizationName: '',
    clientCode: '',
    organizationType: 'hostel',
    contactPerson: '',
    contactPhone: '',
    contactEmail: '',
    billingAddress: {
      street: '',
      city: '',
      state: '',
      pincode: '',
    },
    gstin: '',
    billingFrequency: 'monthly',
    paymentTermsDays: 30,
  });

  const fetchClients = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<ClientItem[]>(`/clients?search=${search}`);
      setClients(data || []);
    } catch (err) {
      console.error('Failed to load clients:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [search]);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/clients', formData);
      setShowAddModal(false);
      setFormData({
        organizationName: '',
        clientCode: '',
        organizationType: 'hostel',
        contactPerson: '',
        contactPhone: '',
        contactEmail: '',
        billingAddress: { street: '', city: '', state: '', pincode: '' },
        gstin: '',
        billingFrequency: 'monthly',
        paymentTermsDays: 30,
      });
      fetchClients();
    } catch (err: any) {
      alert(err.message || 'Error creating client');
    }
  };

  const handleViewClient = async (client: ClientItem) => {
    setSelectedClient(client);
    try {
      const data = await api.get<{ client: ClientItem; locations: any[] }>(`/clients/${client._id}`);
      setLocations(data.locations || []);
    } catch (err) {
      console.error('Failed to load client locations:', err);
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    try {
      await api.post(`/clients/${selectedClient._id}/locations`, {
        locationName: newLocationName,
        locationCode: `LOC-${locations.length + 1}`,
        address: newLocationAddress || selectedClient.billingAddress?.street || 'Campus Branch',
      });
      setNewLocationName('');
      setNewLocationAddress('');
      handleViewClient(selectedClient);
    } catch (err: any) {
      alert(err.message || 'Error adding location');
    }
  };

  const handleArchive = async (id: string) => {
    if (!confirm('Are you sure you want to archive this client? Historical records will remain intact.')) return;
    try {
      await api.delete(`/clients/${id}/archive`);
      fetchClients();
      if (selectedClient?._id === id) setSelectedClient(null);
    } catch (err: any) {
      alert(err.message || 'Error archiving client');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Institutional Client Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Hostels, hotels, hospitals, and colleges with multi-property delivery endpoints & service contracts
          </p>
        </div>
        {user?.role !== 'client' && (
          <Button size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add Institutional Client
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex items-center space-x-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by organization name, code, or contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white text-xs text-slate-800 placeholder-slate-400 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Clients Directory Table */}
      <Card title="Client Directory" subtitle={`Showing ${clients.length} registered organizations`}>
        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">Loading client directory...</div>
        ) : clients.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No clients registered yet. Click &quot;Add Institutional Client&quot; to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Billing Terms</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-brand-700">{c.clientCode}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{c.organizationName}</div>
                      <div className="text-[11px] text-slate-400">{c.billingAddress?.city || 'India'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral" className="capitalize">
                        {c.organizationType}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800 font-medium">{c.contactPerson}</div>
                      <div className="text-[11px] text-slate-400 flex items-center space-x-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{c.contactPhone}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize">{c.billingFrequency}</span>
                      <span className="text-slate-400 block text-[10px]">Net {c.paymentTermsDays} days</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={c.status === 'active' ? 'success' : 'warning'}>
                        {c.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleViewClient(c)}
                        className="px-2.5 py-1 text-xs font-medium text-brand-600 hover:text-brand-800 hover:bg-brand-50 rounded"
                      >
                        Locations
                      </button>
                      {user?.role !== 'client' && c.status === 'active' && (
                        <button
                          onClick={() => handleArchive(c._id)}
                          className="px-2 py-1 text-xs text-slate-400 hover:text-rose-600 rounded"
                          title="Archive client"
                        >
                          <Archive className="w-3.5 h-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Client Detail & Locations Modal */}
      {selectedClient && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedClient.organizationName}</h3>
                <span className="text-xs text-brand-600 font-mono font-bold">
                  Code: {selectedClient.clientCode} | Type: {selectedClient.organizationType.toUpperCase()}
                </span>
              </div>
              <button
                onClick={() => setSelectedClient(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Overview */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <span className="text-slate-400 block">Primary Contact:</span>
                <span className="font-semibold text-slate-800">{selectedClient.contactPerson}</span>
                <div className="text-slate-600 mt-0.5">{selectedClient.contactEmail}</div>
                <div className="text-slate-600">{selectedClient.contactPhone}</div>
              </div>
              <div>
                <span className="text-slate-400 block">Billing & GSTIN:</span>
                <span className="font-semibold text-slate-800">
                  {selectedClient.gstin ? `GST: ${selectedClient.gstin}` : 'Non-GST / Exempt'}
                </span>
                <div className="text-slate-600 mt-0.5">
                  Terms: {selectedClient.billingFrequency} ({selectedClient.paymentTermsDays} days)
                </div>
              </div>
            </div>

            {/* Multi-property / Hostels / Locations list */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                Service Delivery Locations & Hostels ({locations.length})
              </h4>
              <div className="space-y-2">
                {locations.map((loc) => (
                  <div
                    key={loc._id}
                    className="p-3 bg-white border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{loc.locationName}</span>
                      <span className="ml-2 font-mono text-[10px] text-slate-400">[{loc.locationCode}]</span>
                      <div className="text-slate-500 text-[11px] mt-0.5 flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{loc.address}</span>
                      </div>
                    </div>
                    <Badge variant="success">Active Endpoint</Badge>
                  </div>
                ))}
              </div>

              {/* Add Location Form */}
              {user?.role !== 'client' && (
                <form onSubmit={handleAddLocation} className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <div className="text-xs font-semibold text-slate-700">Add New Property / Hostel Block</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="e.g. Block C - Girls Hostel"
                      value={newLocationName}
                      onChange={(e) => setNewLocationName(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-brand-500"
                    />
                    <input
                      type="text"
                      placeholder="Address or Campus Wing"
                      value={newLocationAddress}
                      onChange={(e) => setNewLocationAddress(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                  <Button type="submit" size="sm" variant="outline" className="w-full">
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Save Delivery Endpoint
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Add New Institutional Client</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Organization Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.organizationName}
                    onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="Grand Ivy Hostel"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Client Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.clientCode}
                    onChange={(e) => setFormData({ ...formData, clientCode: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg uppercase"
                    placeholder="GIH-01"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Institution Type</label>
                  <select
                    value={formData.organizationType}
                    onChange={(e) => setFormData({ ...formData, organizationType: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="hostel">Hostel</option>
                    <option value="hotel">Hotel</option>
                    <option value="hospital">Hospital / Clinic</option>
                    <option value="college">College / University</option>
                    <option value="restaurant">Restaurant / Dining</option>
                    <option value="corporate">Corporate</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">GSTIN (Optional)</label>
                  <input
                    type="text"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg uppercase"
                    placeholder="07AAAAA0000A1Z5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="Mr. Sharma"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Phone *</label>
                  <input
                    type="text"
                    required
                    value={formData.contactPhone}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="accounts@grandivy.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Billing Frequency</label>
                  <select
                    value={formData.billingFrequency}
                    onChange={(e) => setFormData({ ...formData, billingFrequency: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Bi-weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Payment Terms (Days)</label>
                  <input
                    type="number"
                    value={formData.paymentTermsDays}
                    onChange={(e) => setFormData({ ...formData, paymentTermsDays: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                    placeholder="30"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Save Institutional Client
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
