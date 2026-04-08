'use client';

import { useEffect, useState } from 'react';
import { salaryAPI } from '../../utils/api';
import { FiDollarSign, FiSettings, FiClock, FiPlus, FiCheck } from 'react-icons/fi';

export default function SalaryPage() {
  const [configs, setConfigs] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({ total_spent: 0, month_spent: 0 });
  const [tab, setTab] = useState<'config' | 'pay' | 'history'>('config');
  const [loading, setLoading] = useState(true);

  // Form states
  const [payForm, setPayForm] = useState({
    user_id: '',
    amount: '',
    allowance: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    leaves: 0,
    present_days: 0,
    total_working: 0
  });

  useEffect(() => {
    if (payForm.user_id && payForm.month && payForm.year) {
      autoCalculate();
    }
  }, [payForm.user_id, payForm.month, payForm.year]);

  const autoCalculate = async () => {
    try {
      const { data } = await salaryAPI.calculate({
        user_id: parseInt(payForm.user_id),
        month: payForm.month,
        year: payForm.year
      });
      setPayForm(prev => ({
        ...prev,
        amount: (data.expected_salary - data.allowance).toString(), // Base part as string
        allowance: data.allowance.toString(),
        leaves: data.leaves,
        present_days: data.present_days,
        total_working: data.total_working_days
      }));
    } catch (err) {
      console.error("Calculation failed", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [c, h, s] = await Promise.all([
        salaryAPI.getConfigs(),
        salaryAPI.getHistory(),
        salaryAPI.getStats()
      ]);
      setConfigs(c.data);
      setHistory(h.data);
      setStats(s.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateConfig = async (userId: number, base: number, allowance: number) => {
    try {
      await salaryAPI.updateConfig({ user_id: userId, base_salary: base, allowance: allowance });
      loadData();
    } catch (err) {
      alert("Failed to update config");
    }
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payForm.user_id || !payForm.amount) return;
    try {
      await salaryAPI.paySalary({
        user_id: parseInt(payForm.user_id),
        amount: parseFloat(payForm.amount),
        allowance: parseFloat(payForm.allowance || '0'),
        month: payForm.month,
        year: payForm.year
      });
      alert("Payment recorded successfully");
      loadData();
      setTab('history');
    } catch (err) {
      alert("Failed to record payment");
    }
  };

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Salary Management</h1>
          <p className="text-gray-500 dark:text-gray-400">Track and manage employee compensations</p>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
            <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">Total Spent</p>
            <p className="text-2xl font-black text-primary">₹{stats.total_spent.toLocaleString()}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
            <p className="text-xs text-gray-500 uppercase font-bold tracking-wider mb-1">This Month</p>
            <p className="text-2xl font-black text-secondary-500">₹{stats.month_spent.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b dark:border-gray-700">
        <button onClick={() => setTab('config')} 
          className={`px-6 py-3 text-sm font-bold transition flex items-center gap-2 border-b-2 ${
            tab === 'config' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}>
          <FiSettings /> Configuration
        </button>
        <button onClick={() => setTab('pay')} 
          className={`px-6 py-3 text-sm font-bold transition flex items-center gap-2 border-b-2 ${
            tab === 'pay' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}>
          <FiDollarSign /> Pay Salary
        </button>
        <button onClick={() => setTab('history')} 
          className={`px-6 py-3 text-sm font-bold transition flex items-center gap-2 border-b-2 ${
            tab === 'history' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}>
          <FiClock /> Payment History
        </button>
      </div>

      {/* Global Actions */}
      <div className="flex justify-end gap-3">
        <button 
          onClick={async () => {
            try {
              const res = await (await import('../../utils/api')).reportsAPI.salaryReport(payForm.month, payForm.year);
              const blob = new Blob([res.data], { type: 'application/pdf' });
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `Salary_Report_${payForm.month}_${payForm.year}.pdf`;
              a.click();
              window.URL.revokeObjectURL(url);
            } catch (err) {
              alert("Failed to download PDF report");
            }
          }}
          className="btn-secondary text-xs py-2 px-4 flex items-center gap-2 bg-red-50 text-red-600 border-red-100 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30"
        >
          Download PDF Report
        </button>
        <button 
          onClick={async () => {
            try {
              const res = await (await import('../../utils/api')).reportsAPI.salaryReportDocx(payForm.month, payForm.year);
              const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `Salary_Report_${payForm.month}_${payForm.year}.docx`;
              a.click();
              window.URL.revokeObjectURL(url);
            } catch (err) {
              alert("Failed to download Word report");
            }
          }}
          className="btn-secondary text-xs py-2 px-4 flex items-center gap-2 bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30"
        >
          Download Word Report
        </button>
      </div>

      {/* Tab Content: Configuration */}
      {tab === 'config' && (
        <div className="grid grid-cols-1 gap-4">
          <div className="card overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Employee</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Role</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Base Salary (Manual)</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Allowance</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {configs.map(emp => (
                  <SalaryConfigRow 
                    key={emp.user_id} 
                    employee={emp} 
                    onSave={(base, allow) => handleUpdateConfig(emp.user_id, base, allow)} 
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: Pay */}
      {tab === 'pay' && (
        <div className="max-w-2xl mx-auto">
          <div className="card p-8">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <FiPlus className="text-primary" /> Record New Payment
            </h2>
            <form onSubmit={handlePay} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">Select Employee</label>
                  <select 
                    className="input" 
                    value={payForm.user_id} 
                    onChange={e => {
                      const uid = e.target.value;
                      const emp = configs.find(c => c.user_id == uid);
                      setPayForm({ 
                        ...payForm, 
                        user_id: uid, 
                        amount: emp?.base_salary || '', 
                        allowance: emp?.allowance || '' 
                      });
                    }}
                    required
                  >
                    <option value="">-- Select --</option>
                    {configs.map(emp => (
                      <option key={emp.user_id} value={emp.user_id}>{emp.name} ({emp.role})</option>
                    ))}
                  </select>
                </div>
                {payForm.user_id && (
                  <div className="col-span-2 bg-blue-50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-800/30 flex justify-around text-center">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-blue-500">Working Days</p>
                      <p className="text-xl font-black text-blue-700 dark:text-blue-400">{payForm.total_working}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-green-500">Present</p>
                      <p className="text-xl font-black text-green-600 dark:text-green-400">{payForm.present_days}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-red-500">Leaves</p>
                      <p className="text-xl font-black text-red-600 dark:text-red-400">{payForm.leaves}</p>
                    </div>
                  </div>
                )}
                <div>
                  <label className="label">Base Amount (₹)</label>
                  <input 
                    type="number" 
                    className="input" 
                    value={payForm.amount} 
                    onChange={e => setPayForm({ ...payForm, amount: e.target.value })} 
                    required 
                  />
                </div>
                <div>
                  <label className="label">Allowance (₹)</label>
                  <input 
                    type="number" 
                    className="input" 
                    value={payForm.allowance} 
                    onChange={e => setPayForm({ ...payForm, allowance: e.target.value })} 
                  />
                </div>
                <div>
                  <label className="label">Month</label>
                  <select className="input" value={payForm.month} onChange={e => setPayForm({ ...payForm, month: parseInt(e.target.value) })}>
                    {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Year</label>
                  <input type="number" className="input" value={payForm.year} onChange={e => setPayForm({ ...payForm, year: parseInt(e.target.value) })} />
                </div>
              </div>
              <div className="pt-4">
                <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-xl mb-4 flex justify-between items-center">
                  <span className="text-sm font-bold">Total Payout:</span>
                  <span className="text-xl font-black text-primary">
                    ₹{(parseFloat(payForm.amount || '0') + parseFloat(payForm.allowance || '0')).toLocaleString()}
                  </span>
                </div>
                <button type="submit" className="btn-primary w-full py-4 shadow-lg shadow-primary/20">
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab Content: History */}
      {tab === 'history' && (
        <div className="card overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Employee</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Period</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Base</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Allowance</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Total Paid</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-gray-500">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {history.map(item => (
                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition">
                  <td className="px-6 py-4">
                    <div className="font-bold">{item.name}</div>
                    <div className="text-xs text-gray-500">{item.email}</div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">
                    {months[item.month - 1]} {item.year}
                  </td>
                  <td className="px-6 py-4 text-sm">₹{parseFloat(item.amount).toLocaleString()}</td>
                  <td className="px-6 py-4 text-sm text-secondary-500">+₹{parseFloat(item.allowance).toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-full text-sm font-bold">
                      ₹{parseFloat(item.total).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-500">
                    {new Date(item.paid_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">No payment records found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SalaryConfigRow({ employee, onSave }: { employee: any, onSave: (base: number, allow: number) => void }) {
  const [base, setBase] = useState(employee.base_salary || 0);
  const [allow, setAllow] = useState(employee.allowance || 0);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    setBase(employee.base_salary || 0);
    setAllow(employee.allowance || 0);
    setChanged(false);
  }, [employee]);

  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-white/5 transition">
      <td className="px-6 py-4">
        <div className="font-bold">{employee.name}</div>
        <div className="text-xs text-gray-500">{employee.email}</div>
      </td>
      <td className="px-6 py-4">
        <span className="text-xs font-bold uppercase px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">
          {employee.role?.replace('_', ' ')}
        </span>
      </td>
      <td className="px-6 py-4">
        <input 
          type="number" 
          className="input h-9 w-32" 
          value={base} 
          onChange={e => { setBase(e.target.value); setChanged(true); }} 
        />
      </td>
      <td className="px-6 py-4">
        <input 
          type="number" 
          className="input h-9 w-32" 
          value={allow} 
          onChange={e => { setAllow(e.target.value); setChanged(true); }} 
        />
      </td>
      <td className="px-6 py-4">
        {changed && (
          <button 
            onClick={() => { onSave(parseFloat(base), parseFloat(allow)); setChanged(false); }}
            className="flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-dark transition"
          >
            <FiCheck /> Save
          </button>
        )}
      </td>
    </tr>
  );
}
