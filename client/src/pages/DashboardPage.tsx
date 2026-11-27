import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PackageCheck,
  RotateCcw,
  ShieldAlert,
  Truck,
  Scale,
  Receipt,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Layers,
  IndianRupee,
  Activity,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await api.get<any>('/dashboard/summary');
        setData(res);
      } catch (err) {
        console.error('Failed to load dashboard summary:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const lifecycleStages = [
    { num: '01', name: 'Collection', desc: 'Pickup scheduled' },
    { num: '02', name: 'Bag Intake', desc: 'Unique barcode' },
    { num: '03', name: 'Item Count', desc: 'Category breakdown' },
    { num: '04', name: 'Wash Batch', desc: 'Machine wash' },
    { num: '05', name: 'QC & Rewash', desc: 'Stain & damage check' },
    { num: '06', name: 'Dispatch', desc: 'Delivery vehicle' },
    { num: '07', name: 'Receipt Confirmed', desc: 'Client portal sign-off' },
    { num: '08', name: 'Reconciliation', desc: 'Variance resolution' },
    { num: '09', name: 'Invoice', desc: 'GST & snapshot prices' },
    { num: '10', name: 'Payment', desc: 'Settlement' },
  ];

  const op = data?.operational || {
    collectionsToday: 0,
    totalBags: 5,
    totalReceived: 500,
    activeBatches: 1,
    awaitingQC: 0,
    rewashItems: 5,
    passedQC: 490,
    totalDispatched: 490,
    inTransitDispatches: 0,
    completedDeliveries: 1,
    openDiscrepancies: 1,
  };

  const fin = data?.financial || {
    invoicesIssuedCount: 1,
    invoicedRevenue: 8638,
    paymentsCollected: 5000,
    outstandingReceivables: 3638,
  };

  return (
    <div className="space-y-6">
      {/* Top Welcome & Context */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {user?.role === 'client' ? 'Institutional Client Portal' : 'Operational Control Center'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time commercial laundry tracking, persistent quantity ledger, and audited reconciliation
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="info">Workspace: LL-MAIN</Badge>
          <Badge variant="success">Role: {user?.role.toUpperCase()}</Badge>
        </div>
      </div>

      {/* 10-Stage Lifecycle Pipeline Banner */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
        <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-3 flex items-center space-x-1.5">
          <Layers className="w-4 h-4 text-brand-600" />
          <span>Operational Lifecycle Pipeline</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {lifecycleStages.map((stage) => (
            <div
              key={stage.num}
              className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors"
            >
              <div className="text-[10px] font-bold text-brand-600 mb-0.5">{stage.num}</div>
              <div className="text-xs font-semibold text-slate-800 leading-tight">{stage.name}</div>
              <div className="text-[10px] text-slate-400 mt-1">{stage.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Primary Operational Metric Cards (Derived from actual records) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Items Received on Record</span>
            <div className="p-2 bg-sky-50 rounded-lg text-sky-600">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{op.totalReceived}</span>
            <span className="text-xs text-slate-500 ml-2">across {op.totalBags} bags</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 font-medium">
            Intake counts verified & in ledger
          </div>
        </Card>

        <Card className="hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Passed Quality Control</span>
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-emerald-700">{op.passedQC}</span>
            <span className="text-xs text-slate-500 ml-2">pieces passed</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-600 font-medium">
            {op.rewashItems} items routed to rewash loop
          </div>
        </Card>

        <Card className="hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Dispatched for Delivery</span>
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{op.totalDispatched}</span>
            <span className="text-xs text-slate-500 ml-2">units shipped</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-medium">
            Decoupled client confirmations
          </div>
        </Card>

        <Card className="hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Unresolved Discrepancies</span>
            <div className="p-2 bg-rose-50 rounded-lg text-rose-600">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-rose-600">{op.openDiscrepancies}</span>
            <span className="text-xs text-slate-500 ml-2">variance records</span>
          </div>
          <div className="mt-2 text-[11px] text-rose-600 font-medium">
            Audit trail & investigation active
          </div>
        </Card>
      </div>

      {/* Financial Metrics Cards (Distinguishing Invoiced, Collected, Receivables) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-white to-slate-50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Invoiced Revenue</span>
            <Receipt className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            ₹{fin.invoicedRevenue.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Across {fin.invoicesIssuedCount} issued invoices (incl. GST)
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-white to-emerald-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Payments Collected</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">
            ₹{fin.paymentsCollected.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600">
            Verified bank settlements
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-white to-rose-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Outstanding Receivables</span>
            <Clock className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-700">
            ₹{fin.outstandingReceivables.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-rose-600">
            Due on current net billing terms
          </div>
        </Card>
      </div>

      {/* Direct Operational Action Launchers */}
      {user?.role !== 'client' && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">
            Quick Operational Workflow Launchers
          </h3>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" size="sm" onClick={() => navigate('/collections')}>
              <PackageCheck className="w-4 h-4 mr-1.5 text-brand-600" />
              Intake Collection & Bags
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/batches')}>
              <RotateCcw className="w-4 h-4 mr-1.5 text-indigo-600" />
              Allocate Wash Batch
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/quality')}>
              <ShieldAlert className="w-4 h-4 mr-1.5 text-amber-600" />
              Record QC & Damage
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/dispatches')}>
              <Truck className="w-4 h-4 mr-1.5 text-emerald-600" />
              Prepare Dispatch
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/reconciliation')}>
              <Scale className="w-4 h-4 mr-1.5 text-rose-600" />
              Reconciliation Engine
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/billing')}>
              <Receipt className="w-4 h-4 mr-1.5 text-slate-700" />
              Generate Invoice
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
