import React, { useState, useMemo, useRef } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  PieChart,
  Trash2,
  X,
  Camera,
  Image as ImageIcon,
  Pencil,
  Loader2,
  Eye,
  ExternalLink
} from 'lucide-react';
import { useStock } from '../context/StockContext';
import { DailyCashflowRecord } from '../types';
import { formatRupees, formatDateTime } from '../utils/formatters';
import { supabaseService } from '../services/supabaseService';
import { parseCashflowNoteMeta, encodeCashflowNoteMeta } from '../utils/cashflowMetaCodec';

const EXPENSE_CATEGORIES = [
  'Transport/Freight',
  'Shop Rent',
  'Electricity & Utility',
  'Staff Salary & Wages',
  'Tea, Snacks & Refreshment',
  'Packaging & Printing',
  'Maintenance & Repairs',
  'Supplier Advance Payment',
  'Taxes & Govt Fees',
  'Other Expense'
];

const SALE_CATEGORIES = [
  'Counter Sale',
  'Hardware Retail',
  'Electrical',
  'Plumbing',
  'Sanitary & Fittings',
  'Paints & Tools',
  'Building Materials',
  'Customer Khata Collection',
  'Quotation / Project Sale',
  'Other Revenue'
];

export const TransactionsScreen: React.FC = () => {
  const {
    dailyCashflows,
    transactions,
    addCashflowRecord,
    updateCashflowRecord,
    deleteCashflowRecord,
    showToast
  } = useStock();

  const [activeTab, setActiveTab] = useState<0 | 1>(0); // 0 = Cashflow P&L, 1 = Stock Logs

  // Cashflow states
  const [filterType, setFilterType] = useState<'ALL' | 'SALE' | 'EXPENSE'>('ALL');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [cashflowSearch, setCashflowSearch] = useState('');
  const [showAddCashflowModal, setShowAddCashflowModal] = useState(false);
  const [editingCashflow, setEditingCashflow] = useState<DailyCashflowRecord | null>(null);
  const [cashflowAddType, setCashflowAddType] = useState<'SALE' | 'EXPENSE'>('SALE');
  const [cfCategory, setCfCategory] = useState(SALE_CATEGORIES[0]);
  const [cfAmount, setCfAmount] = useState('');
  const [cfPaymentMode, setCfPaymentMode] = useState<'Cash' | 'UPI' | 'Card' | 'Bank' | 'Credit'>('Cash');
  const [cfNote, setCfNote] = useState('');
  const [cfBillPhotoUrl, setCfBillPhotoUrl] = useState('');
  const [cfDate, setCfDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isUploadingBillPhoto, setIsUploadingBillPhoto] = useState(false);
  const [billUploadError, setBillUploadError] = useState('');
  const [billViewerRecord, setBillViewerRecord] = useState<DailyCashflowRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Month selector
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const selectedYear = currentDate.getFullYear();
  const selectedMonth = currentDate.getMonth(); // 0-based
  const selectedMonthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const prevMonth = () => {
    setCurrentDate(new Date(selectedYear, selectedMonth - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(selectedYear, selectedMonth + 1, 1));
  };

  // Stock logs states
  const [stockActionFilter, setStockActionFilter] = useState<'ALL' | 'in' | 'out'>('ALL');
  const [stockSearch, setStockSearch] = useState('');

  // Cashflow calculations
  const monthlyRecords = useMemo(() => {
    return dailyCashflows.filter((cf) => cf.date.startsWith(selectedMonthKey));
  }, [dailyCashflows, selectedMonthKey]);

  const monthlySales = useMemo(() => {
    return monthlyRecords
      .filter((cf) => cf.type === 'SALE')
      .reduce((sum, cf) => sum + cf.amount, 0);
  }, [monthlyRecords]);

  const monthlyExpenses = useMemo(() => {
    return monthlyRecords
      .filter((cf) => cf.type === 'EXPENSE')
      .reduce((sum, cf) => sum + cf.amount, 0);
  }, [monthlyRecords]);

  const salesCount = useMemo(
    () => monthlyRecords.filter((cf) => cf.type === 'SALE').length,
    [monthlyRecords]
  );
  const expensesCount = useMemo(
    () => monthlyRecords.filter((cf) => cf.type === 'EXPENSE').length,
    [monthlyRecords]
  );

  const monthlyNetProfit = monthlySales - monthlyExpenses;
  const isProfit = monthlyNetProfit >= 0;
  const marginPct =
    monthlySales > 0 ? ((monthlyNetProfit / monthlySales) * 100).toFixed(1) : '0';

  // Today calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const todayRecords = useMemo(() => {
    return dailyCashflows.filter((cf) => cf.date === todayStr);
  }, [dailyCashflows, todayStr]);

  const todaySales = todayRecords
    .filter((cf) => cf.type === 'SALE')
    .reduce((sum, cf) => sum + cf.amount, 0);
  const todayExpenses = todayRecords
    .filter((cf) => cf.type === 'EXPENSE')
    .reduce((sum, cf) => sum + cf.amount, 0);
  const todayNet = todaySales - todayExpenses;

  // Available categories for sub-filter chips
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    monthlyRecords.forEach((cf) => {
      if (cf.category) set.add(cf.category);
    });
    return Array.from(set);
  }, [monthlyRecords]);

  // Filtered Cashflows
  const filteredCashflows = useMemo(() => {
    const q = cashflowSearch.trim().toLowerCase();
    return monthlyRecords.filter((cf) => {
      const matchesType = filterType === 'ALL' || cf.type === filterType;
      const matchesCategory =
        selectedCategoryFilter === null || cf.category === selectedCategoryFilter;
      if (!q) return matchesType && matchesCategory;
      const noteMeta = parseCashflowNoteMeta(cf.note);
      const matchesSearch =
        cf.category.toLowerCase().includes(q) ||
        noteMeta.cleanNote.toLowerCase().includes(q) ||
        cf.paymentMode.toLowerCase().includes(q) ||
        String(cf.amount).includes(q) ||
        (Boolean(noteMeta.billPhotoUrl) && ('bill'.includes(q) || 'photo'.includes(q)));
      return matchesType && matchesCategory && matchesSearch;
    });
  }, [monthlyRecords, filterType, selectedCategoryFilter, cashflowSearch]);

  // Grouped Cashflows by Date
  const groupedCashflows = useMemo(() => {
    const groups: { [date: string]: DailyCashflowRecord[] } = {};
    filteredCashflows.forEach((cf) => {
      if (!groups[cf.date]) groups[cf.date] = [];
      groups[cf.date].push(cf);
    });
    // Sort dates descending
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [filteredCashflows]);

  // Filtered Stock Logs
  const filteredStockLogs = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesAction = stockActionFilter === 'ALL' || tx.action === stockActionFilter;
      const matchesSearch =
        tx.itemName.toLowerCase().includes(stockSearch.toLowerCase()) ||
        tx.note.toLowerCase().includes(stockSearch.toLowerCase());
      return matchesAction && matchesSearch;
    });
  }, [transactions, stockActionFilter, stockSearch]);

  const openAddCashflowModal = (type: 'SALE' | 'EXPENSE') => {
    setEditingCashflow(null);
    setCashflowAddType(type);
    setCfCategory(type === 'SALE' ? SALE_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    setCfAmount('');
    setCfPaymentMode('Cash');
    setCfNote('');
    setCfBillPhotoUrl('');
    setCfDate(new Date().toISOString().split('T')[0]);
    setBillUploadError('');
    setShowAddCashflowModal(true);
  };

  const openEditCashflowModal = (record: DailyCashflowRecord) => {
    const meta = parseCashflowNoteMeta(record.note);
    setEditingCashflow(record);
    setCashflowAddType(record.type);
    setCfCategory(
      record.category || (record.type === 'SALE' ? SALE_CATEGORIES[0] : EXPENSE_CATEGORIES[0])
    );
    setCfAmount(String(record.amount || ''));
    setCfPaymentMode(record.paymentMode || 'Cash');
    setCfNote(meta.cleanNote);
    setCfBillPhotoUrl(meta.billPhotoUrl);
    setCfDate(record.date || new Date().toISOString().split('T')[0]);
    setBillUploadError('');
    setShowAddCashflowModal(true);
  };

  const handleBillPhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBillUploadError('');
    setIsUploadingBillPhoto(true);
    try {
      const uploadedUrl = await supabaseService.uploadImageToCloudinary(file);
      setCfBillPhotoUrl(uploadedUrl);
      showToast('Bill photo uploaded! Save entry to sync.');
    } catch (err: any) {
      const msg = err?.message || 'Bill photo upload failed, please retry.';
      setBillUploadError(msg);
      showToast(msg);
    } finally {
      setIsUploadingBillPhoto(false);
    }
  };

  const handleSaveCashflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingBillPhoto) return;
    const amt = parseFloat(cfAmount);
    if (!amt || amt <= 0) return;

    const encodedNote = encodeCashflowNoteMeta({
      cleanNote: cfNote.trim(),
      billPhotoUrl: cfBillPhotoUrl.trim(),
    });

    if (editingCashflow) {
      updateCashflowRecord({
        ...editingCashflow,
        date: cfDate,
        type: cashflowAddType,
        category: cfCategory,
        amount: amt,
        paymentMode: cfPaymentMode,
        note: encodedNote,
      });
    } else {
      addCashflowRecord({
        date: cfDate,
        type: cashflowAddType,
        category: cfCategory,
        amount: amt,
        paymentMode: cfPaymentMode,
        note: encodedNote,
      });
    }

    setEditingCashflow(null);
    setCfAmount('');
    setCfNote('');
    setCfBillPhotoUrl('');
    setBillUploadError('');
    setShowAddCashflowModal(false);
  };

  return (
    <div className="space-y-4 pb-20 md:pb-8">
      {/* Top Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Transactions & Cashflow</h1>
          <p className="text-xs text-slate-500">
            Daily Sales, Expenses & Monthly Operating P&L Summary
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab(0)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 0
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PieChart className="w-4 h-4" />
            <span>Sales & Expenses (P&L)</span>
          </button>
          <button
            onClick={() => setActiveTab(1)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 1
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Stock Logs ({transactions.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 0 ? (
        // Tab 1: Daily P&L Cashflow
        <div className="space-y-4">
          {/* Month Selector Bar */}
          <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs flex items-center justify-between">
            <button
              onClick={prevMonth}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>{monthName}</span>
            </div>
            <button
              onClick={nextMonth}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Android App Style Monthly P&L Summary Card */}
          <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-lg border border-slate-800 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 font-semibold border-b border-slate-800 pb-3">
              <span>Net Profit for this month</span>
              <span className="bg-slate-800 text-emerald-400 px-2.5 py-0.5 rounded-full font-bold">
                Margin: {marginPct}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  Total Sales
                </span>
                <div className="text-2xl font-black text-emerald-400 mt-1">
                  {formatRupees(monthlySales)}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{salesCount} sales recorded</p>
              </div>

              <div>
                <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                  <TrendingDown className="w-3.5 h-3.5 text-red-400" />
                  Total Expenses
                </span>
                <div className="text-2xl font-black text-red-400 mt-1">
                  {formatRupees(monthlyExpenses)}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{expensesCount} expenses recorded</p>
              </div>
            </div>

            {/* Today's Live Banner */}
            <div className="bg-slate-800/80 rounded-2xl p-3 flex flex-wrap items-center justify-between text-xs gap-2 border border-slate-700/50">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                Today's Live:
              </span>
              <div className="flex items-center gap-3 font-bold">
                <span className="text-emerald-400">Sales: +₹{todaySales}</span>
                <span className="text-red-400">Expenses: -₹{todayExpenses}</span>
                <span className={todayNet >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                  Net: {todayNet >= 0 ? '+' : '-'}₹{Math.abs(todayNet)}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons: Big Green + Add Sale and Big Red - Add Expense */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => openAddCashflowModal('SALE')}
              className="py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-5 h-5" />
              <span>+ Add Sale</span>
            </button>

            <button
              onClick={() => openAddCashflowModal('EXPENSE')}
              className="py-3.5 px-4 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-sm rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-5 h-5" />
              <span>- Add Expense</span>
            </button>
          </div>

          {/* Cashflow Filter & Search Bar */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-medium">
                <button
                  onClick={() => setFilterType('ALL')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    filterType === 'ALL'
                      ? 'bg-blue-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({monthlyRecords.length})
                </button>
                <button
                  onClick={() => setFilterType('SALE')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    filterType === 'SALE'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🟢 Sales ({salesCount})
                </button>
                <button
                  onClick={() => setFilterType('EXPENSE')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    filterType === 'EXPENSE'
                      ? 'bg-red-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🔴 Expenses ({expensesCount})
                </button>
              </div>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={cashflowSearch}
                  onChange={(e) => setCashflowSearch(e.target.value)}
                  placeholder="Search title, category, note…"
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Category Filter Chips */}
            {availableCategories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-2 no-scrollbar border-t border-slate-100">
                <button
                  onClick={() => setSelectedCategoryFilter(null)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                    selectedCategoryFilter === null
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All
                </button>
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() =>
                      setSelectedCategoryFilter(selectedCategoryFilter === cat ? null : cat)
                    }
                    className={`px-3 py-1 rounded-xl text-xs font-semibold shrink-0 border transition-all ${
                      selectedCategoryFilter === cat
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Grouped Records List by Date */}
          <div className="space-y-3">
            {groupedCashflows.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-400 text-xs font-medium border border-slate-200/80">
                No entries recorded for {monthName}. Use + Add Sale or - Add Expense to track money in/out.
              </div>
            ) : (
              groupedCashflows.map(([dateStr, entries]) => {
                const daySales = entries
                  .filter((e) => e.type === 'SALE')
                  .reduce((sum, e) => sum + e.amount, 0);
                const dayExpenses = entries
                  .filter((e) => e.type === 'EXPENSE')
                  .reduce((sum, e) => sum + e.amount, 0);
                const dayNet = daySales - dayExpenses;
                const isToday = dateStr === todayStr;

                return (
                  <div
                    key={dateStr}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden"
                  >
                    {/* Day Group Header */}
                    <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                      <span>{isToday ? `Today (${dateStr})` : dateStr}</span>
                      <div className="flex items-center gap-2">
                        {daySales > 0 && <span className="text-emerald-400">+{daySales}</span>}
                        {dayExpenses > 0 && <span className="text-red-400">-{dayExpenses}</span>}
                        <span className={dayNet >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                          Net: {dayNet >= 0 ? '+' : '-'}₹{Math.abs(dayNet)}
                        </span>
                      </div>
                    </div>

                    {/* Day Entries */}
                    <div className="divide-y divide-slate-100">
                      {entries.map((cf) => {
                        const isSale = cf.type === 'SALE';
                        const noteMeta = parseCashflowNoteMeta(cf.note);
                        const hasBillPhoto = Boolean(noteMeta.billPhotoUrl);

                        return (
                          <div
                            key={cf.id}
                            className="p-3.5 sm:p-4 space-y-2.5 text-xs hover:bg-slate-50/70 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                    isSale
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {isSale ? (
                                    <ArrowDownLeft className="w-4 h-4" />
                                  ) : (
                                    <ArrowUpRight className="w-4 h-4" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-slate-900">{cf.category}</span>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                      {cf.paymentMode}
                                    </span>
                                    {hasBillPhoto && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                        <ImageIcon className="w-3 h-3" />
                                        Bill Photo
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                                    {noteMeta.cleanNote ? noteMeta.cleanNote : cf.category}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <div
                                  className={`font-black text-sm mr-1 ${
                                    isSale ? 'text-emerald-600' : 'text-red-600'
                                  }`}
                                >
                                  {isSale ? '+' : '-'}
                                  {formatRupees(cf.amount)}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openEditCashflowModal(cf)}
                                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                  title="Edit / Attach Bill Photo"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                {confirmDeleteId === cf.id ? (
                                  <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        deleteCashflowRecord(cf.id);
                                      }}
                                      className="text-[10px] font-bold text-rose-700 hover:underline px-1"
                                    >
                                      Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="text-[10px] font-semibold text-slate-500 px-1"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(cf.id)}
                                    className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Uncropped Bill Photo Strip */}
                            {hasBillPhoto && (
                              <button
                                type="button"
                                onClick={() => setBillViewerRecord(cf)}
                                className="w-full sm:w-auto sm:min-w-[260px] flex items-center gap-3 p-2 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 transition-all text-left group"
                              >
                                <div className="w-16 h-12 rounded-lg bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                  <img
                                    src={noteMeta.billPhotoUrl}
                                    alt={`${isSale ? 'Sale' : 'Expense'} bill`}
                                    className="w-full h-full object-contain"
                                    loading="lazy"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] font-bold text-slate-800 group-hover:text-blue-700 flex items-center gap-1">
                                    <Eye className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                    <span>View Attached {isSale ? 'Sale' : 'Expense'} Bill</span>
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    Tap to open full-size receipt photo
                                  </p>
                                </div>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        // Tab 2: Stock Logs (Inventory Movements)
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setStockActionFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  stockActionFilter === 'ALL'
                    ? 'bg-white text-blue-600 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Actions
              </button>
              <button
                onClick={() => setStockActionFilter('in')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  stockActionFilter === 'in'
                    ? 'bg-white text-emerald-600 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stock In
              </button>
              <button
                onClick={() => setStockActionFilter('out')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  stockActionFilter === 'out'
                    ? 'bg-white text-red-600 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stock Out
              </button>
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search inventory logs…"
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden divide-y divide-slate-100">
            {filteredStockLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-medium">
                No inventory logs recorded yet. Stock movement entries automatically record here when items are added or issued.
              </div>
            ) : (
              filteredStockLogs.map((tx, idx) => {
                const isIn = tx.action === 'in';
                return (
                  <div
                    key={tx.clientId || `tx_${tx.createdAt}_${idx}`}
                    className="p-3.5 sm:p-4 flex items-center justify-between gap-3 text-xs hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isIn ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {isIn ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{tx.itemName}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {formatDateTime(tx.createdAt)} {tx.note ? `· ${tx.note}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`font-black text-sm ${
                          isIn ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {isIn ? '+' : '-'}{tx.qty} {tx.unit}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Balance: {tx.balance} {tx.unit}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Cashflow Modal (Sale / Expense + Bill Photo Upload) */}
      {showAddCashflowModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-slate-900">
                {editingCashflow
                  ? cashflowAddType === 'SALE'
                    ? 'Edit Sale Record'
                    : 'Edit Expense Record'
                  : cashflowAddType === 'SALE'
                  ? 'Add Sale Record'
                  : 'Add Expense Record'}
              </h2>
              <button
                type="button"
                disabled={isUploadingBillPhoto}
                onClick={() => setShowAddCashflowModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl disabled:opacity-40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCashflow} className="p-5 space-y-4 overflow-y-auto">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setCashflowAddType('SALE');
                    if (!SALE_CATEGORIES.includes(cfCategory)) {
                      setCfCategory(SALE_CATEGORIES[0]);
                    }
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    cashflowAddType === 'SALE'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sale (Revenue)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCashflowAddType('EXPENSE');
                    if (!EXPENSE_CATEGORIES.includes(cfCategory)) {
                      setCfCategory(EXPENSE_CATEGORIES[0]);
                    }
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    cashflowAddType === 'EXPENSE'
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Expense (Cost)
                </button>
              </div>

              {/* Date & Category */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={cfDate}
                    onChange={(e) => setCfDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={cfCategory}
                    onChange={(e) => setCfCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {!(cashflowAddType === 'SALE' ? SALE_CATEGORIES : EXPENSE_CATEGORIES).includes(
                      cfCategory
                    ) &&
                      cfCategory && <option value={cfCategory}>{cfCategory}</option>}
                    {(cashflowAddType === 'SALE' ? SALE_CATEGORIES : EXPENSE_CATEGORIES).map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Amount (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={cfAmount}
                  onChange={(e) => setCfAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-black focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Payment Mode */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Payment Mode
                </label>
                <div className="grid grid-cols-5 gap-1 text-[11px]">
                  {(['Cash', 'UPI', 'Card', 'Bank', 'Credit'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCfPaymentMode(m)}
                      className={`py-1.5 rounded-lg font-bold border transition-all ${
                        cfPaymentMode === m
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Note / Description
                </label>
                <input
                  type="text"
                  value={cfNote}
                  onChange={(e) => setCfNote(e.target.value)}
                  placeholder="e.g. Freight for pipe delivery"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Bill / Receipt Photo Upload Section */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    {cashflowAddType === 'SALE' ? 'Sale Bill Photo (Optional)' : 'Expense Bill Photo (Optional)'}
                  </span>
                  {cfBillPhotoUrl && !isUploadingBillPhoto && (
                    <button
                      type="button"
                      onClick={() => setCfBillPhotoUrl('')}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                {cfBillPhotoUrl && (
                  <div className="rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-center">
                    <img
                      src={cfBillPhotoUrl}
                      alt="Attached bill preview"
                      className="max-h-44 w-auto object-contain rounded-lg"
                    />
                  </div>
                )}

                {billUploadError && (
                  <p className="text-[11px] font-semibold text-rose-600">{billUploadError}</p>
                )}

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBillPhotoFileChange}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleBillPhotoFileChange}
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isUploadingBillPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="py-2 px-3 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-400 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {isUploadingBillPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    <span>{cfBillPhotoUrl ? 'Replace File' : 'Upload Bill'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isUploadingBillPhoto}
                    onClick={() => cameraInputRef.current?.click()}
                    className="py-2 px-3 bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-400 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {isUploadingBillPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    ) : (
                      <Camera className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    <span>Take Photo</span>
                  </button>
                </div>
              </div>

              <div className="pt-1 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isUploadingBillPhoto}
                  onClick={() => setShowAddCashflowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingBillPhoto}
                  className={`px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow-xs transition-colors disabled:opacity-50 ${
                    cashflowAddType === 'SALE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {isUploadingBillPhoto
                    ? 'Uploading Photo...'
                    : editingCashflow
                    ? 'Save Changes'
                    : `Save ${cashflowAddType === 'SALE' ? 'Sale' : 'Expense'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Bill Photo Viewer Modal */}
      {billViewerRecord && (() => {
        const meta = parseCashflowNoteMeta(billViewerRecord.note);
        if (!meta.billPhotoUrl) return null;
        const isSale = billViewerRecord.type === 'SALE';
        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setBillViewerRecord(null)}
          >
            <div
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        isSale ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {isSale ? 'SALE BILL' : 'EXPENSE BILL'}
                    </span>
                    <span className="text-xs font-bold text-slate-500">{billViewerRecord.date}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 truncate mt-1">
                    {billViewerRecord.category} · {formatRupees(billViewerRecord.amount)}
                  </h3>
                  {meta.cleanNote && (
                    <p className="text-xs text-slate-500 truncate">{meta.cleanNote}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={meta.billPhotoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                    title="Open original image in new tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setBillViewerRecord(null)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-900 flex items-center justify-center overflow-auto flex-1">
                <img
                  src={meta.billPhotoUrl}
                  alt="Full bill receipt"
                  className="max-h-[70vh] w-auto object-contain rounded-lg"
                />
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
