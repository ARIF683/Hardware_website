import { Item, LedgerAccount, LedgerEntry, QuotationRecord, DailyCashflowRecord, ShopProfile, DynamicUiConfig } from '../types';

export const initialShopProfile: ShopProfile = {
  name: "S.A.HARDWARE",
  tagline: "Inventory & Smart Billing Hub",
  phone: "",
  address: "",
  gstin: "",
  upiId: "",
  currency: "₹",
  logo: "/logos/ic_stock_logo.png",
  bankName: "",
  accountHolder: "",
  accountNumber: "",
  ifscCode: "",
  branchName: "",
  qrCodeUrl: null,
  signatureUrl: null,
  roleTitle: "",
  supervisorName: ""
};

export const initialUiConfig: DynamicUiConfig = {
  theme: {
    primaryColor: "#2563EB",
    accentColor: "#1D4ED8",
    storeTitle: "S.A.HARDWARE",
    tagline: "Inventory & Smart Billing Hub"
  },
  features: {
    showQuickActions: true,
    showLowStockAlert: true,
    showRecentTransactions: true,
    allowDirectBilling: true
  }
};

export const initialItems: Item[] = [];
export const initialLedgerAccounts: LedgerAccount[] = [];
export const initialLedgerEntries: LedgerEntry[] = [];
export const initialQuotations: QuotationRecord[] = [];
export const initialCashflow: DailyCashflowRecord[] = [];
export const initialTransactions: any[] = [];
