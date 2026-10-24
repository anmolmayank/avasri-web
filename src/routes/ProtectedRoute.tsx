/** Role guard for the currently selected property membership. API authorization remains authoritative. */
import { useSyncExternalStore, type PropsWithChildren } from "react";
import { Navigate } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import {
  getActiveMemberships,
  getSelectedMembership,
  hasAccessToken,
  subscribeToAuthSession,
  getHomeRouteForRole,
} from "@/features/auth/utils/authSession";
import { useGetCurrentUserQuery } from "@/features/auth/api";
import type { UserRole } from "@/features/auth/models";
import { ROUTES } from "@/shared/constants";

type ProtectedRouteProps = Readonly<PropsWithChildren<{ allowedRoles?: readonly UserRole[] }>>;

function RouteLoading() {
  return <Box sx={{ minHeight: "50vh", display: "grid", placeItems: "center" }}><CircularProgress size={30} aria-label="Loading authenticated session" /></Box>;
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const authenticated = useSyncExternalStore(subscribeToAuthSession, hasAccessToken, () => false);
  const identity = useGetCurrentUserQuery(undefined, { skip: !authenticated });

  if (!authenticated) return <Navigate replace to={ROUTES.LOGIN} />;
  if (identity.isLoading || identity.isFetching) return <RouteLoading />;
  if (identity.isError || !identity.data?.data) return <Navigate replace to={ROUTES.LOGIN} />;

  const user = identity.data.data;
  const activeMemberships = getActiveMemberships(user);
  if (user.accountStatus !== "active" || activeMemberships.length === 0) {
    return <Navigate replace to={ROUTES.PENDING_ACCESS} />;
  }

  const selectedMembership = getSelectedMembership(user);
  if (!selectedMembership) return <Navigate replace to={ROUTES.SELECT_PROPERTY} />;
  if (allowedRoles && !allowedRoles.includes(selectedMembership.role)) {
    return <Navigate replace to={getHomeRouteForRole(selectedMembership.role)} />;
  }

  return children;
}
