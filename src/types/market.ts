import type { CartLine } from "@/stores/shop";
export type Role =
  "customer" | "owner" | "staff" | "admin" | "support" | "catalog" | "finance";
export type Address = {
  name: string;
  email: string;
  phone: string;
  state: string;
  city: string;
  street: string;
  landmark: string;
};
export type User = {
  joined?: number;
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
};
export type Delivery = "Standard" | "Express" | "Pickup";
export type Payment =
  "Card" | "Transfer" | "USSD" | "Pay on delivery" | "Wallet";
export type Stage =
  | "Placed"
  | "Confirmed"
  | "Packed"
  | "Shipped"
  | "Out for delivery"
  | "Delivered"
  | "Cancelled";
export type Totals = {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
};
export type Purchased = CartLine & {
  rate?: number;
  name: string;
  seller: string;
  category?: string;
  campaign?: string;
  reduction?: number;
};
export type Order = Totals & {
  rates?: Record<string, number>;
  shipments?: Record<string, import("./merchant").Shipment>;
  number: string;
  requestId: string;
  customerId: string;
  created: number;
  address: Address;
  delivery: Delivery;
  station: string;
  payment: Payment;
  walletPaid: number;
  voucher: string;
  lines: Purchased[];
  events: { stage: Stage; at: number }[];
  cancellation?: { reason: string; refund: string };
};
export type ReturnRequest = {
  evidence?: string;
  requestedAt?: number;
  partial?: number;
  resolved?: boolean;
  id: string;
  customerId: string;
  order: string;
  sku: string;
  reason: string;
  condition: string;
  method: string;
  refund: string;
  history?: { at: number; status: string; message: string }[];
  status:
    | "Disputed"
    | "Information requested"
    | "Requested"
    | "Approved"
    | "Picked up"
    | "Inspected"
    | "Refunded"
    | "Rejected";
};
export type Ticket = {
  id: string;
  topic: string;
  order: string;
  messages: string[];
  attachment?: string;
};
export type Profile = {
  addresses: Address[];
  wallet: number;
  ledger: { label: string; amount: number; at: number }[];
  points: number;
  used: string[];
  rewards: string[];
  notifications: { label: string; read: boolean }[];
  preferences: Record<string, string>;
  cards: string[];
  reviews: Record<string, { score: number; title: string; text: string }>;
  threads: Record<string, string[]>;
  tickets: Ticket[];
};
export type Audit = {
  failed?: boolean;
  actor: string;
  at: number;
  area: string;
  target: string;
  action: string;
  reason: string;
  before: string;
  after: string;
};
export type Market = {
  broadcasts?: {
    at: number;
    channel: string;
    audience: string;
    message: string;
  }[];
  hiddenReviews?: string[];
  questions?: {
    id: string;
    product: string;
    buyer: string;
    seller: string;
    text: string;
    answer?: string;
  }[];
  traffic?: Record<string, { views: number; carts: number }>;
  applications?: {
    id: string;
    campaign: string;
    product: string;
    seller: string;
    state: string;
  }[];
  blocked?: Record<string, string[]>;

  audit?: Audit[];
  disabled?: string[];
  hidden?: string[];
  flags?: string[];
  categories?: import("./catalogue").Category[];
  brands?: string[];
  rules?: import("./catalogue").Rules;
  content?: import("./catalogue").Content[];
  rate?: number;
  business?: import("./merchant").BusinessData;
  users: Record<string, User>;
  credentials: Record<string, string>;
  profiles: Record<string, Profile>;
  orders: Order[];
  returns: ReturnRequest[];
  sold: Record<string, number>;
};
export type Checkout = {
  address: Address;
  delivery: Delivery;
  station: string;
  payment: Payment;
  requestId: string;
  voucher: string;
  cart: CartLine[];
  save: boolean;
};
