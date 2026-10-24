/**
 * Browser-side authentication snapshot and selected property membership.
 * These values drive navigation only; the API validates all permissions.
 */
import { ROUTES, STORAGE_KEYS } from "@/shared/constants";
import type { AuthUser, PropertyMembership, UserRole } from "../models";

const AUTH_SESSION_CHANGED = "app:auth-session-changed";

export function hasAccessToken(): boolean {
  return Boolean(localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN));
}

function isMembership(value: unknown): value is PropertyMembership {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.membershipId === "string" &&
    typeof candidate.propertyId === "string" &&
    typeof candidate.propertyName === "string" &&
    (candidate.role === "owner" || candidate.role === "tenant") &&
    (candidate.status === "pending" || candidate.status === "active" || candidate.status === "revoked") &&
    (typeof candidate.tenantId === "string" || candidate.tenantId === null)
  );
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate._id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.email === "string" &&
    (candidate.accountStatus === "pending" || candidate.accountStatus === "active" || candidate.accountStatus === "disabled") &&
    Array.isArray(candidate.memberships) &&
    candidate.memberships.every(isMembership)
  );
}

export function getAuthenticatedUser(): AuthUser | null {
  const serializedUser = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
  if (!serializedUser) return null;
  try {
    const parsed: unknown = JSON.parse(serializedUser);
    return isAuthUser(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getSelectedPropertyId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.SELECTED_PROPERTY_ID);
}

export function setSelectedPropertyId(propertyId: string): void {
  localStorage.setItem(STORAGE_KEYS.SELECTED_PROPERTY_ID, propertyId);
  notifyAuthSessionChanged();
}

export function clearSelectedPropertyId(): void {
  localStorage.removeItem(STORAGE_KEYS.SELECTED_PROPERTY_ID);
  notifyAuthSessionChanged();
}

export function getActiveMemberships(user: AuthUser | null = getAuthenticatedUser()): PropertyMembership[] {
  return user?.memberships.filter((membership) => membership.status === "active") ?? [];
}

export function getSelectedMembership(user: AuthUser | null = getAuthenticatedUser()): PropertyMembership | null {
  const selectedPropertyId = getSelectedPropertyId();
  if (!selectedPropertyId) return null;
  return getActiveMemberships(user).find((membership) => membership.propertyId === selectedPropertyId) ?? null;
}

export function getHomeRouteForRole(role?: UserRole | null): string {
  if (role === "owner") return ROUTES.OWNER_DASHBOARD;
  if (role === "tenant") return ROUTES.TENANT_DASHBOARD;
  return ROUTES.LOGIN;
}

/** Choose a safe landing route from the backend identity and current property selection. */
export function getLandingRouteForUser(user: AuthUser): string {
  const activeMemberships = getActiveMemberships(user);
  if (user.accountStatus !== "active" || activeMemberships.length === 0) {
    return ROUTES.PENDING_ACCESS;
  }

  const selectedId = getSelectedPropertyId();
  const selected = activeMemberships.find((membership) => membership.propertyId === selectedId);
  if (selected) return getHomeRouteForRole(selected.role);

  // Do not assign the selected property during render. The login handler may
  // select the sole property; a restored legacy session uses the chooser.
  return ROUTES.SELECT_PROPERTY;
}

export function getHomeRouteForCurrentUser(): string {
  const user = getAuthenticatedUser();
  return user ? getLandingRouteForUser(user) : ROUTES.LOGIN;
}

export function notifyAuthSessionChanged(): void {
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGED));
}

export function saveAuthSession(accessToken: string, user: AuthUser): void {
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
  // A fresh login must not inherit a previous account's property selection.
  // LoginForm explicitly selects the sole active property; multiple memberships
  // always go through the property chooser.
  localStorage.removeItem(STORAGE_KEYS.SELECTED_PROPERTY_ID);
  notifyAuthSessionChanged();
}

export function saveAuthenticatedUser(user: AuthUser): void {
  localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
  const currentSelection = getSelectedPropertyId();
  if (currentSelection && !user.memberships.some((membership) =>
    membership.status === "active" && membership.propertyId === currentSelection,
  )) {
    localStorage.removeItem(STORAGE_KEYS.SELECTED_PROPERTY_ID);
  }
  notifyAuthSessionChanged();
}

export function clearAuthSession(): void {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
  localStorage.removeItem(STORAGE_KEYS.SELECTED_PROPERTY_ID);
  notifyAuthSessionChanged();
}

export function subscribeToAuthSession(callback: () => void): () => void {
  window.addEventListener(AUTH_SESSION_CHANGED, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_SESSION_CHANGED, callback);
    window.removeEventListener("storage", callback);
  };
}
