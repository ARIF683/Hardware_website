import React, { useState } from 'react';
import { StockProvider, useStock } from './context/StockContext';
import { Navbar } from './components/Navbar';
import { HomeScreen } from './components/HomeScreen';
import { ItemsScreen } from './components/ItemsScreen';
import { BillingHubScreen } from './components/BillingHubScreen';
import { BillScreen } from './components/BillScreen';
import { TransactionsScreen } from './components/TransactionsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ItemDetailModal } from './components/ItemDetailModal';
import { ItemFormModal } from './components/ItemFormModal';
import { StockTransactionModal } from './components/StockTransactionModal';
import { PrintModal } from './components/PrintModal';
import { CalculatorModal } from './components/CalculatorModal';
import { UnitConversionModal } from './components/UnitConversionModal';
import { AuthGateScreen } from './components/AuthGateScreen';
import { NavigationTab, Item, QuotationRecord } from './types';

class TabErrorBoundary extends React.Component<
  { resetKey: string; onReset: () => void; children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { resetKey: string; onReset: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error?.message || 'Unexpected rendering error' };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, errorMsg: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white rounded-2xl p-8 border border-red-200 shadow-xs text-center max-w-md mx-auto my-8 space-y-3">
          <h3 className="text-base font-bold text-slate-900">Something went wrong loading this view</h3>
          <p className="text-xs text-slate-500 break-words">{this.state.errorMsg}</p>
          <button
            onClick={() => {
              this.setState({ hasError: false, errorMsg: '' });
              this.props.onReset();
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors"
          >
            Reload View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const MainAppContent: React.FC = () => {
  const { isAuthed, isVerifyingSession, toastMessage, shopProfile, effectiveThemeColor } = useStock();

  const hexToRgba = (hex: string, alpha: number) => {
    if (!hex || hex[0] !== '#') return `rgba(59, 130, 246, ${alpha})`;
    try {
      const clean = hex.slice(1);
      const rgbHex = clean.length === 8 ? clean.slice(2) : clean;
      const r = parseInt(rgbHex.slice(0, 2), 16);
      const g = parseInt(rgbHex.slice(2, 4), 16);
      const b = parseInt(rgbHex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    } catch (e) {
      console.warn('Invalid theme hex color fallback:', hex, e);
      return `rgba(59, 130, 246, ${alpha})`;
    }
  };

  // Navigation tab
  const [currentTab, setCurrentTab] = useState<NavigationTab>('HOME');

  // Item modals state
  const [selectedDetailItemId, setSelectedDetailItemId] = useState<string | null>(null);
  const [showItemForm, setShowItemForm] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<Item | null>(null);

  // Quick transaction modal
  const [transactionItem, setTransactionItem] = useState<Item | null>(null);
  const [transactionAction, setTransactionAction] = useState<'in' | 'out'>('in');

  // Full-screen purchase bill flow
  const [showBillFlow, setShowBillFlow] = useState(false);

  // Print modal
  const [printDoc, setPrintDoc] = useState<{
    type: 'quotation' | 'bill';
    data: QuotationRecord;
  } | null>(null);

  // Utility modals
  const [showCalculator, setShowCalculator] = useState(false);
  const [showConverter, setShowConverter] = useState(false);

  // Low stock filter trigger from Home
  const [lowStockFilterActive, setLowStockFilterActive] = useState(false);

  if (isVerifyingSession && !isAuthed) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-blue-600 animate-spin mb-3" />
        <p className="text-sm font-bold text-slate-800">Verifying session…</p>
        <p className="text-xs text-slate-500 mt-1">Checking active account with authentication server</p>
      </div>
    );
  }

  if (!isAuthed) {
    return <AuthGateScreen />;
  }

  const handleOpenNewItem = () => {
    setItemToEdit(null);
    setShowItemForm(true);
  };

  const handleEditItem = (item: Item) => {
    setSelectedDetailItemId(null);
    setItemToEdit(item);
    setShowItemForm(true);
  };

  const handleOpenTransaction = (item: Item, action: 'in' | 'out') => {
    setTransactionItem(item);
    setTransactionAction(action);
  };

  const handleOpenPrint = (type: 'quotation' | 'bill', data: QuotationRecord) => {
    setPrintDoc({ type, data });
  };

  const handleFilterLowStockFromHome = () => {
    setLowStockFilterActive(true);
    setCurrentTab('ITEMS');
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans w-full max-w-full overflow-x-hidden">
      <style>{`
        :root {
          --color-blue-50: ${hexToRgba(effectiveThemeColor, 0.08)} !important;
          --color-blue-100: ${hexToRgba(effectiveThemeColor, 0.15)} !important;
          --color-blue-200: ${hexToRgba(effectiveThemeColor, 0.25)} !important;
          --color-blue-500: ${effectiveThemeColor} !important;
          --color-blue-600: ${effectiveThemeColor} !important;
          --color-blue-700: ${hexToRgba(effectiveThemeColor, 0.85)} !important;
          --color-blue-900: ${hexToRgba(effectiveThemeColor, 0.95)} !important;
          --color-brand-blue: ${effectiveThemeColor} !important;
          --color-brand-blue-dark: ${hexToRgba(effectiveThemeColor, 0.85)} !important;
          --color-indigo-600: ${effectiveThemeColor} !important;
          --color-indigo-700: ${hexToRgba(effectiveThemeColor, 0.85)} !important;
          --color-indigo-50: ${hexToRgba(effectiveThemeColor, 0.08)} !important;
        }
      `}</style>
      {/* Top Navigation Bar */}
      <div className={printDoc ? 'print:hidden' : undefined}>
        <Navbar
          currentTab={currentTab}
          onSelectTab={(tab) => {
            setShowBillFlow(false);
            setLowStockFilterActive(false);
            setCurrentTab(tab);
          }}
          onOpenNewItem={handleOpenNewItem}
          onOpenQuickBill={() => setShowBillFlow(true)}
          onOpenCalculator={() => setShowCalculator(true)}
          onOpenConverter={() => setShowConverter(true)}
        />
      </div>

      {/* Main View Port */}
      <main
        className={`flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 overflow-x-hidden ${
          printDoc ? 'print:hidden' : ''
        }`}
      >
        <TabErrorBoundary
          resetKey={`${currentTab}_${showBillFlow}`}
          onReset={() => setShowBillFlow(false)}
        >
          {showBillFlow ? (
            <BillScreen
              onBack={() => setShowBillFlow(false)}
              onOpenCalculator={() => setShowCalculator(true)}
            />
          ) : (
            <>
              {currentTab === 'HOME' && (
                <HomeScreen
                  onNavigateTab={(tab) => setCurrentTab(tab)}
                  onOpenItemDetail={(id) => setSelectedDetailItemId(id)}
                  onOpenQuickBill={() => setShowBillFlow(true)}
                  onOpenNewItem={handleOpenNewItem}
                  onFilterLowStock={handleFilterLowStockFromHome}
                />
              )}

              {currentTab === 'ITEMS' && (
                <ItemsScreen
                  onOpenItemDetail={(id) => setSelectedDetailItemId(id)}
                  onOpenNewItem={handleOpenNewItem}
                  onOpenTransaction={handleOpenTransaction}
                  initialLowStockFilter={lowStockFilterActive}
                />
              )}

              {currentTab === 'BILLING' && (
                <BillingHubScreen
                  onOpenQuickBill={() => setShowBillFlow(true)}
                  onOpenPrint={handleOpenPrint}
                />
              )}

              {currentTab === 'TRANSACTIONS' && <TransactionsScreen />}

              {currentTab === 'SETTINGS' && <SettingsScreen />}
            </>
          )}
        </TabErrorBoundary>
      </main>

      {/* Toast Notification Popup */}
      {toastMessage && (
        <div className="print:hidden fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur-md text-white px-5 py-2.5 rounded-2xl shadow-xl border border-slate-700 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 duration-200 flex items-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modals */}
      {selectedDetailItemId && (
        <ItemDetailModal
          itemId={selectedDetailItemId}
          onClose={() => setSelectedDetailItemId(null)}
          onEdit={handleEditItem}
          onOpenTransaction={handleOpenTransaction}
        />
      )}

      {showItemForm && (
        <ItemFormModal
          isOpen={showItemForm}
          itemToEdit={itemToEdit}
          onClose={() => {
            setShowItemForm(false);
            setItemToEdit(null);
          }}
        />
      )}

      {transactionItem && (
        <StockTransactionModal
          item={transactionItem}
          initialAction={transactionAction}
          onClose={() => setTransactionItem(null)}
        />
      )}

      {printDoc && (
        <PrintModal
          isOpen={true}
          type={printDoc.type}
          data={printDoc.data}
          shopProfile={shopProfile}
          onClose={() => setPrintDoc(null)}
        />
      )}

      <CalculatorModal
        isOpen={showCalculator}
        onClose={() => setShowCalculator(false)}
      />

      <UnitConversionModal
        isOpen={showConverter}
        onClose={() => setShowConverter(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <StockProvider>
      <MainAppContent />
    </StockProvider>
  );
}
