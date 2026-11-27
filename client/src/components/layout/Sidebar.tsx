import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Truck,
  Scale,
  Receipt,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { user } = useAuth();
  const isClient = user?.role === 'client';

  const navItems = isClient
    ? [
        { name: 'Portal Overview', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Collections & Bags', path: '/collections', icon: PackageCheck },
        { name: 'Dispatches & Receipts', path: '/dispatches', icon: Truck },
        { name: 'Reconciliation', path: '/reconciliation', icon: Scale },
        { name: 'Invoices & Statements', path: '/billing', icon: Receipt },
      ]
    : [
        { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'Clients', path: '/clients', icon: Building2 },
        { name: 'Collections & Bags', path: '/collections', icon: PackageCheck },
        { name: 'Processing Batches', path: '/batches', icon: RotateCcw },
        { name: 'Quality Control', path: '/quality', icon: ShieldCheck },
        { name: 'Dispatch & Deliveries', path: '/dispatches', icon: Truck },
        { name: 'Reconciliation', path: '/reconciliation', icon: Scale },
        { name: 'Billing & Invoices', path: '/billing', icon: Receipt },
        { name: 'Reports', path: '/reports', icon: BarChart3 },
        { name: 'Settings', path: '/settings', icon: Settings },
      ];

  return (
    <aside
      className={`bg-slate-900 text-slate-300 flex flex-col transition-all duration-200 border-r border-slate-800 shrink-0 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center space-x-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center text-white shrink-0 shadow-sm">
            <Layers className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <span className="font-bold text-white text-base tracking-tight">LaundryLoop</span>
              <span className="block text-[10px] text-brand-400 font-medium uppercase tracking-wider">
                Ops Platform
              </span>
            </div>
          )}
        </div>
        <button
          onClick={onToggle}
          className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-600 text-white font-semibold shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              } ${collapsed ? 'justify-center' : 'space-x-3'}`
            }
            title={collapsed ? item.name : undefined}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.name}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Role Pill Footer */}
      {!collapsed && (
        <div className="p-4 border-t border-slate-800 text-xs">
          <div className="text-slate-400 font-medium">Logged Role:</div>
          <div className="mt-1 flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-white font-semibold uppercase tracking-wider text-[11px]">
              {user?.role || 'Guest'}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
