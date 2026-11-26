import type { MarketCountry } from "../lib/market";
import type { CustomerUser } from "./auth";

export type AddressLabel = "home" | "work" | "other";

export interface CustomerAddress {
  id: string;
  label: AddressLabel;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  district: string | null;
  state: string;
  postalCode: string;
  country: MarketCountry;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfileData {
  user: CustomerUser;
  defaultAddress: CustomerAddress | null;
}

export interface UpdateProfilePayload {
  fullName?: string | null;
  phone?: string | null;
}

export interface UpdateProfileData {
  user: CustomerUser;
}

export interface AddressListData {
  items: CustomerAddress[];
}

export interface AddressDetailData {
  address: CustomerAddress;
}

export interface CreateAddressPayload {
  label: AddressLabel;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  landmark?: string | null;
  city?: string;
  district?: string | null;
  state?: string;
  postalCode: string;
  country: MarketCountry;
  isDefault?: boolean;
}

export interface UpdateAddressPayload {
  label?: AddressLabel;
  fullName?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string | null;
  landmark?: string | null;
  city?: string;
  district?: string | null;
  state?: string;
  postalCode?: string;
  country?: MarketCountry;
  isDefault?: boolean;
}

export interface DeleteAddressData {
  id: string;
  deleted: boolean;
  newDefaultAddressId: string | null;
}

export interface PostalLookupData {
  found: boolean;
  country: MarketCountry;
  postalCode: string;
  city: string | null;
  district: string | null;
  state: string | null;
  stateCode: string | null;
}
