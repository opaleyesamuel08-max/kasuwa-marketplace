import type { Seller, Product } from "./catalogue";
import type { Order } from "./market";
export type Access = "orders" | "products" | "inventory";
export type Member = {
  id: string;
  email: string;
  title: string;
  active: boolean;
  permissions: Access[];
};
export type Promo = {
  code: string;
  kind: "Campaign" | "Percent" | "Fixed";
  value: number;
  min: number;
  limit: number;
  start: string;
  end: string;
  product: string;
  paused: boolean;
};
export type Listing = {
  product: Product;
  state: "Draft" | "Pending" | "Rejected";
  reason?: string;
};
export type Store = Seller & {
  owner: string;
  lastSettlement?: number;
  closed?: boolean;
  costs?: Record<string, number>;
  verified: boolean;
  review?: string;
  rate?: number;
  suspended?: boolean;
  business: Record<string, string>;
  staff: Member[];
  drafts: Listing[];
  approved: Product[];
  archived: string[];
  promos: Promo[];
  payouts: {
    status?: "Held" | "Pending" | "Paid" | "Rejected";
    at: number;
    amount: number;
  }[];
  log: { at: number; actor: string; detail: string }[];
  replies: Record<string, string>;
};
export type Shipment = {
  partner?: string;
  events: Order["events"];
  tracking?: string;
  reason?: string;
};
export type BusinessData = { shops: Store[]; stock: Record<string, number> };
export type Action =
  | { type: "caseReply"; id: string; message: string }
  | { type: "answer"; id: string; text: string }
  | { type: "enrol"; product: string; campaign: string }
  | { type: "cost"; product: string; amount: number }
  | { type: "close"; confirmation: string }
  | { type: "bank"; bank: string; otp: string }
  | { type: "prices"; ids: string[]; percent: number }
  | { type: "save"; product: Product; submit: boolean }
  | { type: "archive" | "restore" | "discard" | "submit"; ids: string[] }
  | { type: "stock"; items: { sku: string; amount: number }[] }
  | { type: "ship"; number: string; from: string; cancel?: string }
  | {
      type: "return";
      id: string;
      from: string;
      status: string;
      message: string;
    }
  | { type: "payout"; amount: number }
  | { type: "promo"; promo: Promo }
  | { type: "pause"; code: string }
  | { type: "staff"; staff: Member }
  | { type: "settings"; data: Record<string, string> }
  | { type: "verify"; clarification?: string; kyc?: string }
  | { type: "message" | "review"; id: string; text: string };
