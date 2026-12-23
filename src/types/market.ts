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
export type Purchased = CartLine & { name: string; seller: string };
export type Order = Totals & {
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
  id: string;
  customerId: string;
  order: string;
  sku: string;
  reason: string;
  condition: string;
  method: string;
  refund: string;
  status:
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
export type Market = {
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
