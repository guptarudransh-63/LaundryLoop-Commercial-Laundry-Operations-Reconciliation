import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Layers, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@laundryloop.internal');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const setDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center text-white mx-auto shadow-md">
          <Layers className="w-7 h-7" />
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          LaundryLoop Operations
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Commercial Laundry Tracking, Reconciliation & Billing Platform
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200/80 rounded-2xl sm:px-10">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center space-x-2 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-medium text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                placeholder="staff@laundryloop.internal"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
              Sign In to Workspace
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          {/* Demo Persona Quick Selectors */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
              <span>Quick Login Demo Personas</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setDemoAccount('admin@laundryloop.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700"
              >
                Owner / Admin
              </button>
              <button
                type="button"
                onClick={() => setDemoAccount('manager@laundryloop.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700"
              >
                Manager
              </button>
              <button
                type="button"
                onClick={() => setDemoAccount('intake@laundryloop.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700"
              >
                Intake Staff
              </button>
              <button
                type="button"
                onClick={() => setDemoAccount('processing@laundryloop.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700"
              >
                Processing Staff
              </button>
              <button
                type="button"
                onClick={() => setDemoAccount('qc@laundryloop.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700"
              >
                QC Staff
              </button>
              <button
                type="button"
                onClick={() => setDemoAccount('dispatch@laundryloop.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700"
              >
                Dispatch Staff
              </button>
              <button
                type="button"
                onClick={() => setDemoAccount('accounts@laundryloop.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700"
              >
                Accounts Staff
              </button>
              <button
                type="button"
                onClick={() => setDemoAccount('hostel@grandhostel.internal')}
                className="px-2.5 py-1.5 text-left border border-slate-200 rounded hover:bg-slate-50 font-medium text-slate-700 text-brand-600"
              >
                Hostel Client
              </button>
            </div>
          </div>

          <div className="mt-4 text-center">
            <Link to="/register" className="text-xs text-brand-600 hover:text-brand-700 font-medium">
              Create a new operational user account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
