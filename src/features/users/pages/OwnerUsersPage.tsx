/** Manage access to the selected property using property memberships. */
import { useMemo, useState, type ReactNode, type SubmitEvent } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import PersonAddAlt1RoundedIcon from "@mui/icons-material/PersonAddAlt1Rounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { getSelectedPropertyId, getAuthenticatedUser } from "@/features/auth/utils/authSession";
import type { UserRole } from "@/features/auth/models";
import {
  useAddPropertyMembershipMutation,
  useGetPropertyMembershipsQuery,
  useLazyGetUsersQuery,
  useRevokePropertyMembershipMutation,
  useUpdatePropertyMembershipMutation,
} from "@/features/users/api";
import { useGetTenantsQuery } from "@/features/tenant/api";
import type { PropertyMembershipMember, UserAccount } from "@/features/users/models";
import type { Tenant } from "@/features/tenant/models";
import { getApiErrorMessage } from "@/shared/utils";
import { useSnackbar } from "@/feedback/useSnackbar";
import { ConfirmDialog } from "@/feedback/ConfirmDialog";

const EMPTY_MEMBERS: PropertyMembershipMember[] = [];
const EMPTY_TENANTS: Tenant[] = [];

function membershipStatusColor(status: PropertyMembershipMember["status"]): "success" | "warning" | "default" {
  if (status === "active") return "success";
  if (status === "pending") return "warning";
  return "default";
}

export default function OwnerUsersPage() {
  const propertyId = getSelectedPropertyId();
  const membershipsQuery = useGetPropertyMembershipsQuery(propertyId ?? "", { skip: !propertyId });
  const tenantsQuery = useGetTenantsQuery();
  const members = membershipsQuery.data?.data ?? EMPTY_MEMBERS;
  const tenants = tenantsQuery.data?.data ?? EMPTY_TENANTS;
  const linkedTenantIds = useMemo(
    () => new Set(members.filter((member) => member.status !== "revoked" && member.tenantId).map((member) => member.tenantId as string)),
    [members],
  );
  let membershipsContent: ReactNode;
  if (membershipsQuery.isLoading || tenantsQuery.isLoading) {
    membershipsContent = <Box sx={{ minHeight: 160, display: "grid", placeItems: "center" }}><CircularProgress size={30} /></Box>;
  } else if (members.length === 0) {
    membershipsContent = (
      <Paper elevation={0} sx={{ p: 3, border: "1px solid #DCE6DE", borderRadius: 3 }}>
        <Typography sx={{ fontWeight: 700 }}>No property memberships yet</Typography>
        <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 13 }}>Search for a registered account above to add the first co-owner or tenant.</Typography>
      </Paper>
    );
  } else {
    membershipsContent = (
      <Stack spacing={1.5}>
        {members.map((member) => (
          <MembershipCard key={member.membershipId} member={member} propertyId={propertyId ?? ""} tenants={tenants} linkedTenantIds={linkedTenantIds} />
        ))}
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" sx={{ fontSize: { xs: 25, md: 30 }, fontWeight: 800, letterSpacing: -1, color: "#20342B" }}>Users & Property Access</Typography>
        <Typography sx={{ mt: 0.5, fontSize: 13.5, color: "text.secondary" }}>
          Add a registered account to this property as an Owner or Tenant. Roles apply to this property only.
        </Typography>
      </Box>

      {!propertyId && <Alert severity="warning">No property is selected. Choose a property before managing access.</Alert>}
      {(membershipsQuery.isError || tenantsQuery.isError) && <Alert severity="error">Unable to load memberships or tenant records. Verify your Owner access and retry.</Alert>}
      <OnboardMemberForm propertyId={propertyId} tenants={tenants} members={members} />

      <Box>
        <Typography sx={{ fontSize: 17, fontWeight: 800, mb: 1.5 }}>Property memberships</Typography>
        {membershipsContent}
      </Box>
    </Stack>
  );
}

function OnboardMemberForm({
  propertyId,
  tenants,
  members,
}: {
  readonly propertyId: string | null;
  readonly tenants: readonly Tenant[];
  readonly members: readonly PropertyMembershipMember[];
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("tenant");
  const [tenantId, setTenantId] = useState("");
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [accountMessage, setAccountMessage] = useState("");
  const [findUser, findUserState] = useLazyGetUsersQuery();
  const [addMembership, addState] = useAddPropertyMembershipMutation();
  const { success, error: showError } = useSnackbar();

  const submitSearch = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    setAccount(null);
    setAccountMessage("");
    if (!normalizedEmail || !propertyId) return;
    try {
      const result = await findUser({ email: normalizedEmail }).unwrap();
      const found = result.data[0] ?? null;
      if (!found) {
        setAccountMessage("No account was found for this email. Ask the person to register first, then search again.");
        return;
      }
      if (found.accountStatus === "disabled") {
        setAccountMessage("This account is disabled and cannot be added to a property.");
        return;
      }
      const existingMembership = members.find((member) => member.user?._id === found._id);
      if (existingMembership && existingMembership.status !== "revoked") {
        setAccountMessage("This account already has a membership for the selected property.");
        return;
      }
      if (existingMembership?.status === "revoked") {
        setAccountMessage("This account has a revoked membership for the selected property. Reactivate its existing membership in the list below instead of adding a duplicate.");
        return;
      }
      setAccount(found);
      setAccountMessage("Account found. Choose the property role and, for a Tenant, optionally link an existing tenant record.");
    } catch (error: unknown) {
      showError(getApiErrorMessage(error, "Unable to search for this account."));
    }
  };

  const submitAdd = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!propertyId || !account) return;
    try {
      const response = await addMembership({
        propertyId,
        body: {
          userId: account._id,
          role,
          ...(role === "tenant" ? { tenantId: tenantId || null } : {}),
        },
      }).unwrap();
      success(response.data.status === "active" ? "Property access granted." : "Pending membership created. Link a tenant record to activate tenant access.");
      setAccount(null);
      setAccountMessage("");
      setEmail("");
      setTenantId("");
      setRole("tenant");
    } catch (error: unknown) {
      showError(getApiErrorMessage(error, "Unable to add this membership."));
    }
  };

  const alreadyLinkedTenantIds = new Set(members.filter((member) => member.status !== "revoked" && member.tenantId).map((member) => member.tenantId as string));

  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 2.5 }, border: "1px solid #DCE6DE", borderRadius: 3 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
        <PersonAddAlt1RoundedIcon sx={{ color: "#47765E" }} />
        <Typography sx={{ fontSize: 15, fontWeight: 800 }}>Add a member</Typography>
      </Stack>
      <Stack component="form" onSubmit={submitSearch} direction={{ xs: "column", sm: "row" }} spacing={1.25}>
        <TextField label="Registered account email" type="email" size="small" value={email} onChange={(event) => { setEmail(event.target.value); setAccount(null); setAccountMessage(""); }} required fullWidth />
        <Button type="submit" variant="outlined" startIcon={<SearchRoundedIcon />} disabled={!propertyId || findUserState.isFetching} sx={{ minWidth: 130 }}>
          {findUserState.isFetching ? "Searching…" : "Find account"}
        </Button>
      </Stack>
      {accountMessage && <Alert severity={account ? "success" : "info"} sx={{ mt: 1.5 }}>{accountMessage}</Alert>}

      {account && <Stack component="form" onSubmit={submitAdd} direction={{ xs: "column", md: "row" }} spacing={1.25} sx={{ mt: 2, alignItems: { xs: "stretch", md: "center" } }}>
        <Box sx={{ minWidth: { md: 180 }, flex: 1 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 700 }}>{account.name}</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 11.5 }}>{account.email}</Typography>
          <Chip size="small" sx={{ mt: 0.5 }} label={`Account ${account.accountStatus}`} variant="outlined" />
        </Box>
        <Select size="small" value={role} onChange={(event) => { setRole(event.target.value as UserRole); if (event.target.value !== "tenant") setTenantId(""); }} sx={{ minWidth: 145 }}>
          <MenuItem value="owner">Owner</MenuItem>
          <MenuItem value="tenant">Tenant</MenuItem>
        </Select>
        {role === "tenant" && <Select size="small" value={tenantId} onChange={(event) => setTenantId(String(event.target.value))} displayEmpty sx={{ minWidth: 230, flex: 1 }}>
          <MenuItem value=""><em>Link tenant record later</em></MenuItem>
          {tenants.filter((tenant) => !alreadyLinkedTenantIds.has(tenant._id)).map((tenant) => <MenuItem key={tenant._id} value={tenant._id}>{tenant.tenantName} · {tenant.apartmentNumber}</MenuItem>)}
        </Select>}
        <Button type="submit" variant="contained" startIcon={<PersonAddAlt1RoundedIcon />} disabled={addState.isLoading} sx={{ boxShadow: "none", minWidth: 145 }}>
          {addState.isLoading ? "Adding…" : "Add to property"}
        </Button>
      </Stack>}
    </Paper>
  );
}

function MembershipCard({
  member,
  propertyId,
  tenants,
  linkedTenantIds,
}: {
  readonly member: PropertyMembershipMember;
  readonly propertyId: string;
  readonly tenants: readonly Tenant[];
  readonly linkedTenantIds: ReadonlySet<string>;
}) {
  const signedInUser = getAuthenticatedUser();
  const [tenantId, setTenantId] = useState(member.tenantId ?? "");
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [updateMembership, updateState] = useUpdatePropertyMembershipMutation();
  const [revokeMembership, revokeState] = useRevokePropertyMembershipMutation();
  const { success, error: showError } = useSnackbar();
  const isCurrentUser = signedInUser?._id === member.user?._id;
  const needsTenantLink = member.role === "tenant" && member.status !== "active";
  const availableTenants = tenants.filter((tenant) => !linkedTenantIds.has(tenant._id) || tenant._id === member.tenantId);

  const handleLink = async () => {
    if (!tenantId) return;
    try {
      await updateMembership({ propertyId, membershipId: member.membershipId, body: { role: "tenant", status: "active", tenantId } }).unwrap();
      success("Tenant record linked and membership activated.");
    } catch (error: unknown) {
      showError(getApiErrorMessage(error, "Unable to link the tenant record."));
    }
  };

  const handleReactivate = async () => {
    try {
      const body = member.role === "tenant"
        ? { role: "tenant" as const, status: "active" as const, tenantId: tenantId || null }
        : { role: "owner" as const, status: "active" as const, tenantId: null };
      await updateMembership({ propertyId, membershipId: member.membershipId, body }).unwrap();
      success("Property membership reactivated.");
    } catch (error: unknown) {
      showError(getApiErrorMessage(error, "Unable to reactivate this membership."));
    }
  };

  const handleRevoke = async () => {
    try {
      await revokeMembership({ propertyId, membershipId: member.membershipId }).unwrap();
      setConfirmRevoke(false);
      success("Property access revoked.");
    } catch (error: unknown) {
      showError(getApiErrorMessage(error, "Unable to revoke property access."));
    }
  };

  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 2.5 }, border: "1px solid #DCE6DE", borderRadius: 3 }}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { xs: "stretch", md: "center" } }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: { md: 245 }, flex: 1 }}>
          <Avatar sx={{ bgcolor: member.role === "owner" ? "#DCE9D8" : "#DCE9D8", color: member.role === "owner" ? "#47765E" : "#285C49", fontWeight: 750 }}>{member.user?.name?.trim().charAt(0).toUpperCase() ?? "?"}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 750, fontSize: 13.5 }}>{member.user?.name ?? "Unavailable account"}{isCurrentUser ? " (you)" : ""}</Typography>
            <Typography noWrap sx={{ color: "text.secondary", fontSize: 11.5 }}>{member.user?.email ?? "Account details unavailable"}</Typography>
            {member.role === "tenant" && member.tenantName && <Typography sx={{ color: "text.secondary", fontSize: 11.5 }}>{member.tenantName} · {member.apartmentNumber}</Typography>}
          </Box>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <Chip size="small" label={member.role === "owner" ? "Owner" : "Tenant"} variant="outlined" />
          <Chip size="small" label={member.status} color={membershipStatusColor(member.status)} variant="outlined" />
        </Stack>
        {needsTenantLink && <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ minWidth: { md: 310 } }}>
          <Select size="small" displayEmpty value={tenantId} onChange={(event) => setTenantId(String(event.target.value))} sx={{ minWidth: 190, flex: 1 }}>
            <MenuItem value=""><em>Select tenant record</em></MenuItem>
            {availableTenants.map((tenant) => <MenuItem key={tenant._id} value={tenant._id}>{tenant.tenantName} · {tenant.apartmentNumber}</MenuItem>)}
          </Select>
          {member.status === "revoked" ? (
            <Button size="small" variant="outlined" startIcon={<SaveOutlinedIcon />} onClick={() => void handleReactivate()} disabled={!tenantId || updateState.isLoading}>Reactivate</Button>
          ) : (
            <Button size="small" variant="contained" startIcon={<LinkRoundedIcon />} onClick={() => void handleLink()} disabled={!tenantId || updateState.isLoading} sx={{ boxShadow: "none" }}>Link</Button>
          )}
        </Stack>}
        {member.status === "revoked" && member.role === "owner" && <Button size="small" variant="outlined" startIcon={<SaveOutlinedIcon />} onClick={() => void handleReactivate()} disabled={updateState.isLoading}>Reactivate</Button>}
        {member.status !== "revoked" && <Button size="small" color="error" variant="text" startIcon={<BlockRoundedIcon />} onClick={() => setConfirmRevoke(true)} disabled={isCurrentUser || revokeState.isLoading}>Revoke</Button>}
      </Stack>
      {isCurrentUser && <Typography sx={{ mt: 1, fontSize: 11.5, color: "text.secondary" }}>Your own membership cannot be revoked from this screen.</Typography>}
      <ConfirmDialog
        open={confirmRevoke}
        title="Revoke property access?"
        message={`This will remove ${member.user?.name ?? "this user"}’s access to this property. Their account and access to other properties will remain unchanged.`}
        confirmText="Revoke access"
        loading={revokeState.isLoading}
        onConfirm={() => void handleRevoke()}
        onCancel={() => setConfirmRevoke(false)}
      />
    </Paper>
  );
}
