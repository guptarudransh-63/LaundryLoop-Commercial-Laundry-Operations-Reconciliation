import React from 'react';
import { Settings, Shield, Building, Database } from 'lucide-react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';

export const SettingsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          System & Workspace Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Configure laundry workspace profile, tax settings, staff permissions, and item categories
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Workspace Profile" subtitle="General laundry organization details">
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Workspace Code:</span>
              <span className="font-semibold text-slate-800">LL-MAIN</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Facility Name:</span>
              <span className="font-semibold text-slate-800">LaundryLoop Central Facility</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Default Currency:</span>
              <span className="font-semibold text-slate-800">INR (₹)</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Default GST Rate:</span>
              <span className="font-semibold text-slate-800">18%</span>
            </div>
          </div>
        </Card>

        <Card title="Database & Security Status" subtitle="Audit logs and connection state">
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">API Version:</span>
              <span className="font-semibold text-slate-800">v1.0.0</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">RBAC Enforcement:</span>
              <Badge variant="success">Strict Backend RBAC Active</Badge>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Movement Ledger:</span>
              <Badge variant="info">Append-Only Immutable Ledger</Badge>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Audit Logging:</span>
              <Badge variant="success">Enabled</Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
