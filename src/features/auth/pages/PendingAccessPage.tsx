import { useSyncExternalStore } from "react";
import { Navigate } from "react-router-dom";
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import { ROUTES } from "@/shared/constants";
import BrandMark from "@/shared/components/BrandMark";
import { useGetCurrentUserQuery } from "@/features/auth/api";
import { getActiveMemberships, getLandingRouteForUser, hasAccessToken, subscribeToAuthSession, clearAuthSession } from "@/features/auth/utils/authSession";

export default function PendingAccessPage() {
  const authenticated = useSyncExternalStore(subscribeToAuthSession, hasAccessToken, () => false);
  const identity = useGetCurrentUserQuery(undefined, { skip: !authenticated });

  if (!authenticated) return <Navigate replace to={ROUTES.LOGIN} />;
  if (identity.isLoading || identity.isFetching) return <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}><CircularProgress /></Box>;
  if (identity.isError || !identity.data?.data) return <Navigate replace to={ROUTES.LOGIN} />;

  const user = identity.data.data;
  const active = getActiveMemberships(user);
  if (user.accountStatus === "active" && active.length > 0) {
    return <Navigate replace to={getLandingRouteForUser(user)} />;
  }

  const disabled = user.accountStatus === "disabled";
  const pendingMemberships = user.memberships.filter((membership) => membership.status === "pending");
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", bgcolor: "#F4F7F2", px: 2, py: 4 }}>
      <Paper elevation={0} sx={{ width: "100%", maxWidth: 550, p: { xs: 3, sm: 5 }, borderRadius: 4, border: "1px solid #DCE6DE", textAlign: "center" }}>
        <Stack direction="row" spacing={1.25} sx={{ justifyContent: "center", alignItems: "center", mb: 3 }}>
          <BrandMark size={38} />
          <Box sx={{ textAlign: "left" }}>
            <Typography sx={{ color: "primary.main", fontSize: 20, fontWeight: 800, lineHeight: 1.1 }}>Avasri</Typography>
            <Typography sx={{ color: "text.secondary", fontSize: 11.5, mt: 0.3 }}>From land to living.</Typography>
          </Box>
        </Stack>
        <Box sx={{ width: 64, height: 64, mx: "auto", mb: 2, display: "grid", placeItems: "center", borderRadius: 3, bgcolor: disabled ? "#FDE9E7" : "#FFF3D6", color: disabled ? "#B42318" : "#9A6700" }}>
          {disabled ? <ApartmentRoundedIcon fontSize="large" /> : <HourglassTopRoundedIcon fontSize="large" />}
        </Box>
        <Typography sx={{ fontSize: 26, fontWeight: 800, color: "#20342B" }}>{disabled ? "Account disabled" : "Waiting for property access"}</Typography>
        <Typography sx={{ color: "text.secondary", mt: 1, lineHeight: 1.75, fontSize: 14 }}>
          {disabled
            ? "This account has been disabled. Contact your property administrator if you believe this is a mistake."
            : `Hi ${user.name}, your account is created, but no active property membership is available yet. An authorized Owner must add you to a property and, for a Tenant, link your tenant record.`}
        </Typography>
        {!disabled && pendingMemberships.length > 0 && <Alert severity="info" sx={{ mt: 3, textAlign: "left" }}>
          {pendingMemberships.map((membership) => `${membership.propertyName}: ${membership.role === "owner" ? "Owner" : "Tenant"} membership pending`).join(" · ")}
        </Alert>}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: 3, justifyContent: "center" }}>
          <Button variant="contained" startIcon={<RefreshRoundedIcon />} onClick={() => void identity.refetch()} disabled={identity.isFetching || disabled}>Check access</Button>
          <Button variant="outlined" startIcon={<LogoutRoundedIcon />} onClick={() => { clearAuthSession(); window.location.assign(ROUTES.LOGIN); }}>Sign out</Button>
        </Stack>
      </Paper>
    </Box>
  );
}
