import React, { useState } from 'react';
import { Search, Bell, LogOut, User as UserIcon, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';

export const Header: React.FC = () => {
  const { user, logout, switchDemoRole } = useAuth();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const roles: { role: UserRole; label: string; desc: string }[] = [
    { role: 'admin', label: 'Owner / Admin', desc: 'Full workspace access' },
    { role: 'manager', label: 'Operations Manager', desc: 'Oversight & clients' },
    { role: 'intake', label: 'Intake Staff', desc: 'Collections, bags & counts' },
    { role: 'processing', label: 'Processing Staff', desc: 'Batches & wash cycles' },
    { role: 'qc', label: 'Quality Control', desc: 'Inspections & rewash' },
    { role: 'dispatch', label: 'Dispatch Staff', desc: 'Trips & deliveries' },
    { role: 'accounts', label: 'Accounts Staff', desc: 'Billing & invoices' },
    { role: 'client', label: 'Institutional Client', desc: 'Restricted client portal' },
  ];

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0 shadow-sm z-10">
      {/* Search Input */}
      <div className="flex items-center w-80">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search bags, batches, dispatches, invoices..."
            className="w-full pl-9 pr-4 py-1.5 bg-slate-100 hover:bg-slate-100/80 focus:bg-white text-xs text-slate-800 placeholder-slate-400 rounded-lg border border-transparent focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
          />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center space-x-4">
        {/* Role Switcher (Persona Switcher) */}
        <div className="relative">
          <button
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors shadow-2xs"
            title="Switch staff/client persona"
          >
            <Shield className="w-3.5 h-3.5 text-brand-600" />
            <span>Role:</span>
            <span className="font-semibold text-slate-900 capitalize">{user?.role}</span>
          </button>

          {roleMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
              <div className="px-3 py-1.5 border-b border-slate-100 flex items-center space-x-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>Switch Operational Role</span>
              </div>
              <div className="py-1 max-h-72 overflow-y-auto">
                {roles.map((r) => (
                  <button
                    key={r.role}
                    onClick={() => {
                      switchDemoRole(r.role);
                      setRoleMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs transition-colors flex flex-col ${
                      user?.role === r.role
                        ? 'bg-brand-50 text-brand-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-medium text-slate-900">{r.label}</span>
                    <span className="text-[10px] text-slate-400">{r.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Notifications Icon */}
        <button
          className="relative p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
        </button>

        {/* User Info & Logout */}
        <div className="h-8 border-l border-slate-200"></div>

        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 text-xs font-semibold">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : <UserIcon className="w-4 h-4" />}
          </div>
          <div className="hidden sm:block text-left text-xs leading-tight">
            <div className="font-semibold text-slate-800">{user?.name || 'Staff User'}</div>
            <div className="text-[11px] text-slate-500">{user?.email || 'user@laundryloop.internal'}</div>
          </div>
          <button
            onClick={logout}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors ml-1"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
