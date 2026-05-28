import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/feature/DashboardLayout';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context';
import type { InvoiceItem } from '@/mocks/invoices';
import { mockInvoices, statusStyles } from '@/mocks/invoices';

const statusFilters = ['All', 'Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled'];

export default function InvoicesPage() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchData = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('invoices')
        .select(`
          id, invoice_number, customer_id, title, description, line_items, subtotal, tax_rate, tax_amount, total,
          status, sent_at, paid_at, due_date, created_at,
          customers:customer_id (name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped: InvoiceItem[] = (data || []).map((inv: any) => ({
        id: inv.id,
        invoice_number: inv.invoice_number,
        customer_id: inv.customer_id,
        customer_name: inv.customers?.name || 'Unknown',
        title: inv.title,
        description: inv.description,
        line_items: inv.line_items || [],
        subtotal: inv.subtotal,
        tax_rate: inv.tax_rate,
        tax_amount: inv.tax_amount,
        total: inv.total,
        status: inv.status,
        sent_at: inv.sent_at,
        paid_at: inv.paid_at,
        due_date: inv.due_date,
        created_at: inv.created_at,
      }));

      setInvoices(mapped);
    } catch {
      setInvoices(mockInvoices);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData().then(() => setLoading(false));
  }, [fetchData]);

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      const matchSearch =
        inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
        inv.title.toLowerCase().includes(search.toLowerCase()) ||
        inv.customer_name.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'All' || inv.status === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [invoices, search, statusFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: invoices.length };
    statusFilters.slice(1).forEach((s) => {
      c[s] = invoices.filter((inv) => inv.status === s.toLowerCase()).length;
    });
    return c;
  }, [invoices]);

  const stats = useMemo(() => {
    return {
      total: invoices.length,
      paid: invoices.filter((inv) => inv.status === 'paid').length,
      outstanding: invoices.filter((inv) => inv.status === 'sent' || inv.status === 'overdue').length,
      revenue: invoices.filter((inv) => inv.status === 'paid').reduce((sum, inv) => sum + inv.total, 0),
      outstandingAmount: invoices.filter((inv) => inv.status === 'sent' || inv.status === 'overdue').reduce((sum, inv) => sum + inv.total, 0),
    };
  }, [invoices]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const updates: any = { status: newStatus };
      if (newStatus === 'sent' && !invoices.find((inv) => inv.id === id)?.sent_at) {
        updates.sent_at = new Date().toISOString();
      }
      if (newStatus === 'paid') {
        updates.paid_at = new Date().toISOString();
      }
      const { error } = await supabase.from('invoices').update(updates).eq('id', id);
      if (error) throw error;
      setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status: newStatus as any, sent_at: updates.sent_at || inv.sent_at, paid_at: updates.paid_at || inv.paid_at } : inv)));
    } catch {
      setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status: newStatus as any } : inv)));
    }
  };

  const isOverdue = (inv: InvoiceItem) => {
    if (inv.status === 'paid' || inv.status === 'cancelled' || !inv.due_date) return false;
    return new Date(inv.due_date) < new Date();
  };

  return (
    <DashboardLayout>
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Invoices</h2>
            <p className="text-sm text-gray-500 mt-0.5">{filtered.length} invoice{filtered.length !== 1 ? 's' : ''} found</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Total</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Paid</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.paid}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Outstanding</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{stats.outstanding}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Collected</p>
            <p className="text-2xl font-bold text-brand-gold mt-1">${stats.revenue.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Outstanding $</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">${stats.outstandingAmount.toLocaleString()}</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <i className="ri-loader-4-line animate-spin text-3xl text-brand-gold"></i>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100">
            <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 min-w-0">
                <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by invoice #, title, or customer..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/15 transition-all"
                />
              </div>
            </div>

            <div className="flex gap-1 p-2 border-b border-gray-100 overflow-x-auto">
              {statusFilters.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    statusFilter === s ? 'bg-brand-navy text-white' : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {s}
                  <span className={`ml-1.5 ${statusFilter === s ? 'text-white/60' : 'text-gray-400'}`}>{counts[s] || 0}</span>
                </button>
              ))}
            </div>

            <div className="table-scroll overflow-x-auto">
              <table className="w-full text-left min-w-[950px]">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider">Invoice #</th>
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider">Title</th>
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider">Due Date</th>
                    <th className="px-3 md:px-4 py-3 text-[10px] md:text-xs font-semibold text-gray-500 uppercase tracking-wider w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((inv) => (
                    <tr key={inv.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-3 md:px-4 py-2.5 md:py-3">
                        <span className="text-xs md:text-sm font-mono text-brand-navy font-medium">{inv.invoice_number}</span>
                      </td>
                      <td className="px-3 md:px-4 py-2.5 md:py-3">
                        <span className="text-xs md:text-sm text-gray-600">{new Date(inv.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                      </td>
                      <td className="px-3 md:px-4 py-2.5 md:py-3">
                        <Link to={`/customers/${inv.customer_id}`} className="text-xs md:text-sm text-gray-900 hover:text-brand-navy hover:underline transition-colors">{inv.customer_name}</Link>
                      </td>
                      <td className="px-3 md:px-4 py-2.5 md:py-3 max-w-xs">
                        <p className="text-xs md:text-sm text-gray-900 font-medium truncate" title={inv.title}>{inv.title}</p>
                      </td>
                      <td className="px-3 md:px-4 py-2.5 md:py-3">
                        <span className="text-xs md:text-sm text-gray-900 font-medium">${inv.total.toLocaleString()}</span>
                      </td>
                      <td className="px-3 md:px-4 py-2.5 md:py-3">
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] md:text-xs font-medium ${statusStyles[inv.status] || 'bg-gray-50 text-gray-500'}`}>
                          {inv.status}
                          {isOverdue(inv) && ' (overdue)'}
                        </span>
                      </td>
                      <td className="px-3 md:px-4 py-2.5 md:py-3">
                        <span className={`text-xs md:text-sm ${isOverdue(inv) ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                          {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                        </span>
                      </td>
                      <td className="px-3 md:px-4 py-2.5 md:py-3">
                        <div className="flex items-center gap-1">
                          {user && (user.role === 'admin' || user.role === 'manager') && (
                            <>
                              {inv.status === 'draft' && (
                                <button
                                  onClick={() => handleStatusChange(inv.id, 'sent')}
                                  className="text-brand-cyan hover:bg-brand-cyan/10 rounded-md transition-colors cursor-pointer"
                                  title="Send Invoice"
                                >
                                  <span className="w-6 h-6 md:w-7 md:h-7 flex items-center justify-center"><i className="ri-send-plane-line text-sm"></i></span>
                                </button>
                              )}
                              {(inv.status === 'sent' || inv.status === 'overdue') && (
                                <button
                                  onClick={() => handleStatusChange(inv.id, 'paid')}
                                  className="text-emerald-500 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                                  title="Mark Paid"
                                >
                                  <span className="w-6 h-6 md:w-7 md:h-7 flex items-center justify-center"><i className="ri-check-line text-sm"></i></span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center">
                        <div className="text-gray-300 mb-2"><i className="ri-search-line text-3xl"></i></div>
                        <p className="text-sm text-gray-500">No invoices match your filters.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}