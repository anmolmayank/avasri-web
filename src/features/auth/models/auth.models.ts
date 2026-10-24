/** Authentication models matching the property-membership backend contract. */
import type { ApiResponse } from "@/shared/models";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export type UserRole = "owner" | "tenant";
export type MembershipStatus = "pending" | "active" | "revoked";
export type AccountStatus = "pending" | "active" | "disabled";

/** Authorization is scoped to a property membership, never to the user globally. */
export interface PropertyMembership {
  membershipId: string;
  propertyId: string;
  propertyName: string;
  role: UserRole;
  status: MembershipStatus;
  tenantId: string | null;
}

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  accountStatus: AccountStatus;
  memberships: PropertyMembership[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken: string;
}

export type LoginResponse = ApiResponse<LoginResponseData>;
export type CurrentUserResponse = ApiResponse<AuthUser>;
export type RegisterResponse = ApiResponse<{
  _id: string;
  name: string;
  email: string;
  accountStatus: AccountStatus;
}>;
