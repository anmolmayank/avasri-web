import { useState, type SubmitEvent, useSyncExternalStore } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Alert, Avatar, Box, Button, Card, CardActionArea, CardContent, Chip, CircularProgress, Paper, Stack, TextField, Typography,
} from "@mui/material";
import ApartmentRoundedIcon from "@mui/icons-material/ApartmentRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { ROUTES } from "@/shared/constants";
import BrandMark from "@/shared/components/BrandMark";
import { useGetCurrentUserQuery } from "@/features/auth/api";
import { clearAuthSession, getActiveMemberships, getHomeRouteForRole, hasAccessToken, setSelectedPropertyId, subscribeToAuthSession } from "@/features/auth/utils/authSession";
import { useCreatePropertyMutation } from "@/features/users/api";
import { getApiErrorMessage } from "@/shared/utils";
import { useSnackbar } from "@/feedback/useSnackbar";
import { useAppDispatch } from "@/app/hooks/useAppDispatch";
import { baseApi } from "@/app/api/baseApi";

export default function PropertySelectionPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [propertyName, setPropertyName] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [createProperty, createPropertyState] = useCreatePropertyMutation();
  const { success, error: showError } = useSnackbar();
  const authenticated = useSyncExternalStore(subscribeToAuthSession, hasAccessToken, () => false);
  const identity = useGetCurrentUserQuery(undefined, { skip: !authenticated });

  if (!authenticated) return <Navigate replace to={ROUTES.LOGIN} />;
  if (identity.isLoading || identity.isFetching) return <Box sx={{ minHeight: "50vh", display: "grid", placeItems: "center" }}><CircularProgress /></Box>;
  if (identity.isError || !identity.data?.data) return <Navigate replace to={ROUTES.LOGIN} />;

  const user = identity.data.data;
  const active = getActiveMemberships(user);
  const pending = user.memberships.filter((membership) => membership.status === "pending");
  if (user.accountStatus !== "active" || active.length === 0) return <Navigate replace to={ROUTES.PENDING_ACCESS} />;

  const chooseProperty = (propertyId: string, role: "owner" | "tenant") => {
    // Prevent cached tenant, ticket, and report data from another property showing.
    dispatch(baseApi.util.resetApiState());
    setSelectedPropertyId(propertyId);
    void navigate(getHomeRouteForRole(role), { replace: true });
  };

  const handleCreateProperty = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = propertyName.trim();
    if (!name) return;
    try {
      const response = await createProperty({ name, ...(propertyAddress.trim() ? { address: propertyAddress.trim() } : {}) }).unwrap();
      await identity.refetch();
      dispatch(baseApi.util.resetApiState());
      setSelectedPropertyId(response.data.property._id);
      success("Property created. You have been added as its Owner.");
      void navigate(ROUTES.OWNER_DASHBOARD, { replace: true });
    } catch (error: unknown) {
      showError(getApiErrorMessage(error, "Unable to create this property."));
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#F3F8F4", px: { xs: 2, md: 4 }, py: { xs: 4, md: 7 } }}>
      <Box sx={{ width: "100%", maxWidth: 900, mx: "auto" }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 4 }}>
          <BrandMark size={48} />
          <Box><Typography sx={{ fontSize: 25, fontWeight: 800, color: "#17352B" }}>Choose a property</Typography><Typography sx={{ color: "text.secondary", fontSize: 13.5 }}>Welcome, {user.name}. Select the property you want to open.</Typography></Box>
        </Stack>

        <Stack spacing={1.5}>
          {active.map((membership) => (
            <Card key={membership.membershipId} elevation={0} sx={{ border: "1px solid #DCE7DF", borderRadius: 3, overflow: "hidden" }}>
              <CardActionArea onClick={() => chooseProperty(membership.propertyId, membership.role)}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                    <Avatar variant="rounded" sx={{ bgcolor: membership.role === "owner" ? "#EAF3EB" : "#A8D5A1", color: membership.role === "owner" ? "#1F7A4C" : "#0E3B2E", width: 46, height: 46 }}><ApartmentRoundedIcon /></Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography sx={{ fontWeight: 750, fontSize: 15 }}>{membership.propertyName}</Typography>
                      <Typography sx={{ color: "text.secondary", fontSize: 12.5, mt: 0.3 }}>Open {membership.role === "owner" ? "Owner workspace" : "Tenant portal"}</Typography>
                    </Box>
                    <Chip size="small" label={membership.role === "owner" ? "Owner" : "Tenant"} color={membership.role === "owner" ? "primary" : "success"} variant="outlined" />
                    <ArrowForwardRoundedIcon sx={{ color: "text.secondary" }} />
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Stack>

        {pending.length > 0 && <Alert severity="info" sx={{ mt: 3 }}>
          You also have {pending.length} pending {pending.length === 1 ? "property membership" : "property memberships"}. These properties remain unavailable until an Owner finishes setup.
        </Alert>}

        {active.some((membership) => membership.role === "owner") && <Paper component="form" onSubmit={handleCreateProperty} elevation={0} sx={{ mt: 4, p: { xs: 2, sm: 2.5 }, border: "1px solid #DCE7DF", borderRadius: 3 }}>
          <Typography sx={{ fontSize: 15, fontWeight: 800, mb: 0.5 }}>Create another property</Typography>
          <Typography sx={{ fontSize: 12.5, color: "text.secondary", mb: 2 }}>You will automatically become an Owner of the new property.</Typography>
          <Stack spacing={1.25}>
            <TextField label="Property name" value={propertyName} onChange={(event) => setPropertyName(event.target.value)} required size="small" slotProps={{ htmlInput: { maxLength: 120 } }} />
            <TextField label="Address (optional)" value={propertyAddress} onChange={(event) => setPropertyAddress(event.target.value)} size="small" multiline minRows={2} slotProps={{ htmlInput: { maxLength: 500 } }} />
            <Button type="submit" variant="contained" disabled={createPropertyState.isLoading || !propertyName.trim()} sx={{ alignSelf: "flex-start", boxShadow: "none" }}>{createPropertyState.isLoading ? "Creating…" : "Create property"}</Button>
          </Stack>
        </Paper>}
        <Button sx={{ mt: 3 }} onClick={() => { clearAuthSession(); window.location.assign(ROUTES.LOGIN); }}>Sign out</Button>
      </Box>
    </Box>
  );
}
