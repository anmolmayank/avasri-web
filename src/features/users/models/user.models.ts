import type { AccountStatus, MembershipStatus, UserRole } from "@/features/auth/models";
import type { ApiResponse } from "@/shared/models";

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
}

export interface UserAccount {
  _id: string;
  name: string;
  email: string;
  accountStatus: AccountStatus;
  createdAt?: string;
  updatedAt?: string;
}

export type CreateUserResponse = ApiResponse<UserAccount>;
export type GetUsersResponse = ApiResponse<UserAccount[]>;

export interface PropertyMembershipMember {
  membershipId: string;
  user: UserAccount | null;
  propertyId: string;
  role: UserRole;
  status: MembershipStatus;
  tenantId: string | null;
  tenantName: string | null;
  apartmentNumber: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PropertyMembershipMutationResult {
  membershipId: string;
  userId?: string;
  propertyId?: string;
  role?: UserRole;
  status: MembershipStatus;
  tenantId?: string | null;
}

export type PropertyMembershipListResponse = ApiResponse<PropertyMembershipMember[]>;
export type PropertyMembershipResponse = ApiResponse<PropertyMembershipMutationResult>;

export interface CreatePropertyRequest {
  name: string;
  address?: string;
}

export interface CreatePropertyResult {
  property: {
    _id: string;
    name: string;
    address?: string;
  };
  role: "owner";
  status: "active";
}

export type CreatePropertyResponse = ApiResponse<CreatePropertyResult>;

export interface AddPropertyMembershipRequest {
  userId: string;
  role: UserRole;
  tenantId?: string | null;
}

export interface UpdatePropertyMembershipRequest {
  role?: UserRole;
  status?: MembershipStatus;
  tenantId?: string | null;
}
