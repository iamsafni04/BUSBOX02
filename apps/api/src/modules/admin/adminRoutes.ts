// Admin Portal REST API routes (Stage 02 & 11) connecting all 30 shared Supabase tables to apps/admin.
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../../core/authMiddleware.js";
import { getSupabaseAdmin, getSupabaseAuthClient } from "../../core/supabase.js";
import { isSupabaseConfigured } from "../../config/env.js";
import { writeAuditLog } from "../../core/security.js";

export const adminRouter = Router();

// --- Validation Schemas (Zod) ---

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8).default("BusBox@2026"),
  phone: z.string().min(7).default("+94 77 000 0000"),
  nicNumber: z.string().min(9).default("199500000000"),
  address: z.string().min(3).default("Colombo, Sri Lanka"),
  role: z.enum(["ADMIN", "CUSTOMER", "HUB_OPERATOR", "CONDUCTOR", "BUS_OPERATOR"]),
  hubId: z.string().uuid().optional(),
  employeeCode: z.string().optional(),
  ntcLicenseNo: z.string().optional(),
  licenseExpiryDate: z.string().optional(),
  companyName: z.string().min(2).optional(),
  brNumber: z.string().optional(),
  ntcPermitNo: z.string().optional(),
  emergencyPhone: z.string().optional(),
});

const verifyCustomerSchema = z.object({
  status: z.enum(["VERIFIED", "REJECTED", "UNVERIFIED"]),
  note: z.string().max(240).optional(),
});

const updateUserSchema = z.object({
  role: z.enum(["ADMIN", "CUSTOMER", "HUB_OPERATOR", "CONDUCTOR", "BUS_OPERATOR"]).optional(),
  active: z.boolean().optional(),
  banReason: z.string().max(240).nullable().optional(),
});

const createHubSchema = z.object({
  code: z.string().min(3).max(16),
  name: z.string().min(3),
  city: z.string().min(2).default("Colombo"),
  province: z.string().min(2).default("Western"),
  managerName: z.string().min(2).default("Assigned Hub Lead"),
  phone: z.string().min(6).default("+94 11 000 0000"),
  dailyCapacity: z.number().int().positive().default(100),
  managerEmail: z.string().email().optional(),
  managerPassword: z.string().min(8).optional(),
  managerNic: z.string().min(9).optional(),
  employeeCode: z.string().optional(),
});

const assignHubOperatorSchema = z.object({
  operatorId: z.string().uuid(),
});

const createBusSchema = z.object({
  plateNumber: z.string().min(4),
  parcelCapacity: z.number().int().positive().default(40),
  operatorId: z.string().uuid().optional(),
});

const createRouteSchema = z.object({
  name: z.string().min(3),
  operatorId: z.string().uuid().optional(),
  stops: z.array(z.string().min(2)).min(2),
});

const updatePricingSchema = z.object({
  baseFareLkr: z.number().min(0),
  ratePerKgLkr: z.number().min(0),
  transferHubFeeLkr: z.number().min(0),
  roadsidePickupFeeLkr: z.number().min(0),
  codCommissionPercent: z.number().min(0).max(100),
  conductorSharePercent: z.number().min(0).max(100),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().uuid(),
  provider: z.string().min(2),
  providerReference: z.string().min(3),
  amountMinor: z.number().int().nonnegative(),
});

// Helper to normalize LKR rupees <-> minor cents stored in Supabase bigint columns.
const toMinor = (lkr: number) => Math.round(lkr * 100);
const fromMinor = (minor: number | null | undefined) => Math.round(Number(minor || 0) / 100);

// --- 1. Admin Sign-In (Supabase Auth + Strict ADMIN Role Check) ---
adminRouter.post("/auth/login", async (req: Request, res: Response) => {
  if (!isSupabaseConfigured()) {
    res.status(503).json({
      error: "SUPABASE_NOT_CONFIGURED",
      message: "Configure apps/api/.env with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  try {
    const authClient = getSupabaseAuthClient();
    const { data, error } = await authClient.auth.signInWithPassword({
      email: parsed.data.email.trim().toLowerCase(),
      password: parsed.data.password,
    });

    if (error || !data.user || !data.session) {
      res.status(401).json({ error: "INVALID_CREDENTIALS", message: "Invalid admin email or password." });
      return;
    }

    const adminDb = getSupabaseAdmin();
    const { data: profile, error: profileErr } = await adminDb
      .from("profiles")
      .select("id, display_name, role, active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileErr || !profile || profile.role !== "ADMIN") {
      res.status(403).json({
        error: "ADMIN_ROLE_REQUIRED",
        message: "This account does not have ADMIN access to admin.busbox.lk.",
      });
      return;
    }

    if (!profile.active) {
      res.status(403).json({ error: "ACCOUNT_SUSPENDED", message: "Administrator account is inactive." });
      return;
    }

    await writeAuditLog({
      actorId: profile.id,
      actorRole: "ADMIN",
      action: "ADMIN_LOGIN",
      entityType: "profile",
      entityId: profile.id,
    });

    res.json({
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      user: {
        id: profile.id,
        email: data.user.email,
        displayName: profile.display_name,
        role: profile.role,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: "LOGIN_FAILED",
      message: err instanceof Error ? err.message : "Unable to sign in.",
    });
  }
});

// Protect all remaining Admin routes with verified Supabase JWT + ADMIN role.
adminRouter.use(requireAuth, requireRole("ADMIN"));

// --- 2. Aggregated Admin Overview Across ALL 5 Portals' Shared Tables ---
adminRouter.get("/overview", async (_req: Request, res: Response) => {
  try {
    const db = getSupabaseAdmin();
    const [
      hubsRes,
      profilesRes,
      customerProfilesRes,
      busesRes,
      routesRes,
      routeStopsRes,
      tripsRes,
      assignmentsRes,
      parcelsRes,
      ordersRes,
      commissionsRes,
      settlementsRes,
      complaintsRes,
      breakdownsRes,
      exceptionsRes,
      pricingRes,
      notificationsRes,
      operatorsRes,
      handlingEventsRes,
      tripLocationsRes,
      staffRegsRes,
      hubMembershipsRes,
    ] = await Promise.all([
      db.from("hubs").select("*").order("created_at", { ascending: false }),
      db.from("profiles").select("*"),
      db.from("customer_profiles").select("*"),
      db.from("buses").select("*").order("created_at", { ascending: false }),
      db.from("routes").select("*").order("created_at", { ascending: false }),
      db.from("route_stops").select("*").order("position", { ascending: true }),
      db.from("trips").select("*").order("departure_at", { ascending: false }),
      db.from("trip_assignments").select("*"),
      db.from("parcels").select("*").order("created_at", { ascending: false }),
      db.from("orders").select("*").order("created_at", { ascending: false }),
      db.from("commissions").select("*").order("created_at", { ascending: false }),
      db.from("settlements").select("*").order("created_at", { ascending: false }),
      db.from("complaints").select("*").order("created_at", { ascending: false }),
      db.from("breakdown_reports").select("*").order("created_at", { ascending: false }),
      db.from("exceptions").select("*").order("created_at", { ascending: false }),
      db.from("pricing_rules").select("*").eq("active", true).maybeSingle(),
      db.from("notifications").select("*").order("created_at", { ascending: false }).limit(20),
      db.from("bus_operators").select("*").order("created_at", { ascending: false }),
      db.from("handling_events").select("*"),
      db.from("trip_locations").select("*").order("recorded_at", { ascending: false }).limit(200),
      db.from("staff_registrations").select("*"),
      db.from("hub_memberships").select("*"),
    ]);

    const hubs = hubsRes.data ?? [];
    const profiles = profilesRes.data ?? [];
    const customerProfiles = customerProfilesRes.data ?? [];
    const buses = busesRes.data ?? [];
    const routes = routesRes.data ?? [];
    const routeStops = routeStopsRes.data ?? [];
    const trips = tripsRes.data ?? [];
    const assignments = assignmentsRes.data ?? [];
    const parcels = parcelsRes.data ?? [];
    const orders = ordersRes.data ?? [];
    const commissions = commissionsRes.data ?? [];
    const settlements = settlementsRes.data ?? [];
    const complaints = complaintsRes.data ?? [];
    const breakdowns = breakdownsRes.data ?? [];
    const exceptions = exceptionsRes.data ?? [];
    const pricing = pricingRes.data;
    const notifications = notificationsRes.data ?? [];
    const busOperators = operatorsRes.data ?? [];
    const handlingEvents = handlingEventsRes.data ?? [];
    const tripLocations = tripLocationsRes.data ?? [];
    const staffRegs = staffRegsRes.data ?? [];
    const hubMemberships = hubMembershipsRes.data ?? [];

    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const hubMap = new Map(hubs.map((h) => [h.id, h]));
    const customerMap = new Map(customerProfiles.map((c) => [c.id, c]));

    // Map live Supabase tables into the clean Admin Portal UI structures without breaking existing screens.
    const mappedHubs = hubs.map((h) => {
      const mem = hubMemberships.find((m) => m.hub_id === h.id);
      const mgrProfile = mem ? profileMap.get(mem.operator_id) : undefined;
      return {
        id: h.id,
        code: h.code,
        name: h.name,
        city: h.city || h.name.split(" ")[0] || "Colombo",
        province: h.province || "Sri Lanka",
        managerName: mgrProfile?.display_name || h.manager_name || "Unassigned",
        managerEmail: mgrProfile?.email || undefined,
        phone: mgrProfile?.phone || h.phone || "Not set",
        activeParcels: parcels.filter(
          (p) => (p.origin_hub === h.code || p.destination_hub === h.code) && p.parcel_status !== "DELIVERED"
        ).length,
        dailyCapacity: h.daily_capacity || 100,
        status: h.status === "Maintenance" ? "Maintenance" : "Active",
      };
    });

    const mappedCustomers = profiles
      .filter((p) => p.role === "CUSTOMER")
      .map((p) => {
        const cp = customerMap.get(p.id);
        const userOrders = orders.filter((o) => o.customer_id === p.id);
        return {
          id: p.id,
          name: cp?.company_name && cp.company_name !== "Personal Account" ? cp.company_name : p.display_name,
          accountType: cp?.account_type === "CORPORATE" ? "Corporate" : "Individual",
          phone: cp?.phone || p.phone || "Not provided",
          city: cp?.nearest_hub || "Colombo Central",
          nicOrBr: cp?.account_type === "CORPORATE" ? (cp?.br_number || "Pending BR") : (cp?.nic_number || p.nic_number || "Pending NIC"),
          verificationStatus:
            p.verification_status === "VERIFIED"
              ? "Verified"
              : p.verification_status === "REJECTED"
                ? "Rejected"
                : "Unverified",
          totalBookings: userOrders.length,
          codBalanceLkr: fromMinor(userOrders.reduce((s, o) => s + Number(o.amount_minor || 0), 0)),
          status: p.active ? "Active" : "Banned",
          banReason: p.ban_reason || undefined,
        };
      });

    const roleLabelMap: Record<string, "Super Admin" | "Bus Manager" | "Hub Operator" | "Conductor"> = {
      ADMIN: "Super Admin",
      BUS_OPERATOR: "Bus Manager",
      HUB_OPERATOR: "Hub Operator",
      CONDUCTOR: "Conductor",
    };

    const staffRegMap = new Map(staffRegs.map((s) => [s.profile_id, s]));
    const busOpMap = new Map(busOperators.map((o) => [o.profile_id, o]));

    const mappedUsers = profiles
      .filter((p) => p.role !== "CUSTOMER")
      .map((p) => {
        const reg = staffRegMap.get(p.id);
        const busOp = busOpMap.get(p.id);
        const mem = hubMemberships.find((m) => m.operator_id === p.id);
        const assignedHub = mem ? hubMap.get(mem.hub_id) : undefined;
        const assignedScope =
          p.role === "ADMIN"
            ? "All Portals & Governance"
            : p.role === "HUB_OPERATOR" && assignedHub
              ? `${assignedHub.name} (${assignedHub.code})`
              : p.role === "BUS_OPERATOR" && (busOp?.company_name || reg?.company_name)
                ? busOp?.company_name || reg?.company_name
                : `${p.role.replace("_", " ")} Portal`;
        const govCredential =
          p.role === "CONDUCTOR" && reg?.ntc_license_no
            ? `${reg.ntc_license_no}${reg.license_expiry_date ? ` (Exp ${reg.license_expiry_date})` : ""}`
            : p.role === "BUS_OPERATOR" && (reg?.br_number || busOp?.registration_no)
              ? `${reg?.br_number || busOp?.registration_no}${reg?.ntc_permit_no ? ` · ${reg.ntc_permit_no}` : ""}`
              : p.role === "HUB_OPERATOR" && reg?.employee_code
                ? reg.employee_code
                : undefined;

        return {
          id: p.id,
          name: p.display_name,
          email: p.email || `${p.display_name.toLowerCase().replace(/\s+/g, ".")}@busbox.lk`,
          phone: p.phone || reg?.otp_phone || "+94 77 000 0000",
          nicNumber: p.nic_number || reg?.nic_number || "Verified on file",
          role: roleLabelMap[p.role] || "Hub Operator",
          rawRole: p.role,
          assignedScope,
          govCredential,
          status: p.active ? "Active" : "Suspended",
          lastActive: "Synced with Supabase",
        };
      });

    // Real Sri Lankan hub GPS coordinates used when a trip has not posted a GPS ping into trip_locations yet.
    const defaultGpsPoints = [
      { lat: 6.9344, lng: 79.8528, heading: 45 },  // Colombo Central Hub
      { lat: 7.8742, lng: 80.6511, heading: 65 },  // Dambulla (A6/A9)
      { lat: 7.2906, lng: 80.6337, heading: 75 },  // Kandy Central Hub
      { lat: 7.7170, lng: 81.7010, heading: 335 }, // Batticaloa Transfer Hub
      { lat: 6.0329, lng: 80.2170, heading: 155 }, // Galle Southern Hub
    ];

    const mappedBuses = buses.map((b, idx) => {
      const assignment = assignments.find((a) => a.bus_id === b.id);
      const trip = assignment ? trips.find((t) => t.id === assignment.trip_id) : undefined;
      const route = trip ? routes.find((r) => r.id === trip.route_id) : undefined;
      const conductor = assignment ? profileMap.get(assignment.conductor_id) : undefined;
      const operator = profileMap.get(b.operator_id);
      const latestGps = trip ? tripLocations.find((loc) => loc.trip_id === trip.id) : undefined;
      const slot = defaultGpsPoints[idx % defaultGpsPoints.length];
      const busParcels = parcels.filter((p) => p.bus_number === b.plate_number).length;

      return {
        id: b.id,
        plateNumber: b.plate_number,
        operatorName: operator?.display_name || "Partner Bus Operator",
        routeName: route?.name || "Colombo → Batticaloa",
        conductorName: conductor?.display_name || "Assigned Conductor",
        capacityKg: b.parcel_capacity * 10,
        activeParcels: busParcels,
        status: trip?.status === "BREAKDOWN" ? "Breakdown" : trip?.status === "ON_ROUTE" ? "On Route" : "At Hub",
        latitude: latestGps ? Number(latestGps.latitude) : slot.lat,
        longitude: latestGps ? Number(latestGps.longitude) : slot.lng,
        headingDeg: latestGps?.heading_deg != null ? Number(latestGps.heading_deg) : slot.heading,
        speedKmh: trip?.status === "ON_ROUTE" ? 50 : 0,
        currentLocation: route?.name || "Colombo Central Hub",
      };
    });

    const mappedRoutes = routes.map((r, idx) => {
      const stops = routeStops
        .filter((s) => s.route_id === r.id)
        .map((s) => (s.hub_id ? hubMap.get(s.hub_id)?.name || "Hub Stop" : s.roadside_name || "Stop"));
      const [origin = "Origin", destination = "Destination"] = r.name.split(/→|->|-/).map((s: string) => s.trim());
      return {
        id: r.id,
        routeCode: `RT-${String(idx + 1).padStart(2, "0")}`,
        origin,
        destination,
        stops: stops.length ? stops : [origin, destination],
        distanceKm: Math.max(25, stops.length * 45),
        activeBuses: trips.filter((t) => t.route_id === r.id).length,
        status: "Active",
      };
    });

    const mappedParcels = parcels.map((p) => {
      const order = orders.find((o) => o.parcel_id === p.id);
      return {
        bookingNumber: p.booking_number || p.id,
        senderName: p.sender_name,
        receiverName: p.receiver_name,
        routeSummary: `${p.origin_hub} → ${p.destination_hub}`,
        currentLocation: p.bus_number ? `Bus ${p.bus_number}` : p.origin_hub,
        status: p.parcel_status || "BOOKED",
        weightKg: 3.0,
        fareLkr: order ? fromMinor(order.amount_minor) : 950,
        codAmountLkr: 0,
        createdAt: new Date(p.created_at).toLocaleString(),
      };
    });

    const mappedIncidents = [
      ...breakdowns.map((b) => ({
        id: b.id,
        kind: "breakdown" as const,
        type: "Conductor Accident" as const,
        title: b.description,
        reporter: profileMap.get(b.reported_by)?.display_name || "Conductor",
        reference: `BRK-${b.id.slice(0, 6).toUpperCase()}`,
        location: b.location,
        severity: b.resolved_at ? ("Normal" as const) : ("Urgent" as const),
        status: b.resolved_at ? ("Resolved" as const) : ("Open" as const),
        reportedAt: new Date(b.created_at).toLocaleString(),
      })),
      ...complaints.map((c) => ({
        id: c.id,
        kind: "complaint" as const,
        type: "Customer Complaint" as const,
        title: c.description,
        reporter: c.complaint_type,
        reference: c.id,
        location: c.stop_or_hub,
        severity: "Medium" as const,
        status: c.status === "Resolved" ? ("Resolved" as const) : ("Open" as const),
        reportedAt: new Date(c.created_at).toLocaleString(),
      })),
      ...exceptions.map((e) => ({
        id: e.id,
        kind: "exception" as const,
        type: "Customer Care" as const,
        title: e.reason,
        reporter: profileMap.get(e.reported_by)?.display_name || "Staff",
        reference: `EXC-${e.id.slice(0, 6).toUpperCase()}`,
        location: e.parcel_id,
        severity: "Medium" as const,
        status: e.resolved_at ? ("Resolved" as const) : ("Open" as const),
        reportedAt: new Date(e.created_at).toLocaleString(),
      })),
    ];

    const mappedPayouts = settlements.map((s) => ({
      id: s.id,
      category: s.category === "CONDUCTOR_PAYOUT" ? "Conductor Payout" : "COD Customer Payout",
      recipientName: s.recipient_name,
      reference: s.reference,
      parcelsCount: s.parcels_count,
      amountLkr: fromMinor(s.amount_minor),
      status: s.status === "PAID" ? "Paid" : "Pending",
      date: new Date(s.created_at).toLocaleDateString(),
    }));

    // Aggregate real conductor revenue rows from profiles, trip_assignments, handling_events & commissions.
    const mappedConductorRevenue = profiles
      .filter((p) => p.role === "CONDUCTOR")
      .map((conductor) => {
        const conductorAssignments = assignments.filter((a) => a.conductor_id === conductor.id);
        const latestAssign = conductorAssignments[0];
        const bus = latestAssign ? buses.find((b) => b.id === latestAssign.bus_id) : undefined;
        const trip = latestAssign ? trips.find((t) => t.id === latestAssign.trip_id) : undefined;
        const route = trip ? routes.find((r) => r.id === trip.route_id) : undefined;
        const completedTrips = conductorAssignments.filter((a) => {
          const t = trips.find((tr) => tr.id === a.trip_id);
          return t?.status === "COMPLETED";
        }).length;
        const handledEvents = handlingEvents.filter((ev) => ev.actor_id === conductor.id);
        const handledParcels = new Set(handledEvents.map((ev) => ev.parcel_id)).size;
        const earnedMinor = commissions
          .filter((c) => c.conductor_id === conductor.id)
          .reduce((sum, c) => sum + Number(c.amount_minor || 0), 0);
        return {
          id: conductor.id,
          conductorName: conductor.display_name,
          busPlate: bus?.plate_number || "Unassigned",
          routeName: route?.name || "Awaiting Trip Assignment",
          completedTrips,
          parcelsHandled: handledParcels,
          commissionLkr: fromMinor(earnedMinor),
          codCollectedLkr: 0,
        };
      });

    const mappedPricing = pricing
      ? {
          baseFareLkr: fromMinor(pricing.base_fare_minor),
          ratePerKgLkr: fromMinor(pricing.rate_per_kg_minor),
          transferHubFeeLkr: fromMinor(pricing.transfer_hub_fee_minor),
          roadsidePickupFeeLkr: fromMinor(pricing.roadside_pickup_fee_minor),
          codCommissionPercent: Number(pricing.cod_commission_bps || 250) / 100,
          conductorSharePercent: Number(pricing.conductor_share_bps || 1800) / 100,
        }
      : null;

    res.json({
      connected: true,
      counts: {
        hubs: mappedHubs.length,
        customers: mappedCustomers.length,
        staff: mappedUsers.length,
        buses: mappedBuses.length,
        routes: mappedRoutes.length,
        parcels: mappedParcels.length,
        commissions: commissions.length,
        busOperators: busOperators.length,
      },
      hubs: mappedHubs,
      customers: mappedCustomers,
      users: mappedUsers,
      buses: mappedBuses,
      routes: mappedRoutes,
      parcels: mappedParcels,
      payouts: mappedPayouts,
      conductorRevenue: mappedConductorRevenue,
      incidents: mappedIncidents,
      pricing: mappedPricing,
      notifications: notifications.map((n) => ({
        id: n.id,
        title: "BusBox Alert",
        detail: n.message,
        timeAgo: new Date(n.created_at).toLocaleTimeString(),
        unread: !n.read_at,
      })),
      busOperators: busOperators.map((op) => {
        const prof = profileMap.get(op.profile_id);
        const reg = staffRegMap.get(op.profile_id);
        return {
          id: op.id,
          profileId: op.profile_id,
          companyName: op.company_name,
          managerName: prof?.display_name || op.company_name,
          email: prof?.email || "Not set",
          phone: op.phone || prof?.phone || "Not set",
          nicNumber: prof?.nic_number || reg?.nic_number || "Not set",
          registrationNo: op.registration_no || reg?.br_number || "Pending BR",
          ntcPermitNo: op.ntc_permit_no || reg?.ntc_permit_no || "Pending Permit",
          approvalStatus: op.approval_status || "PENDING",
          active: prof?.active ?? true,
          busCount: buses.filter((b) => b.operator_id === op.profile_id).length,
        };
      }),
    });
  } catch (err) {
    res.status(500).json({
      error: "OVERVIEW_FETCH_FAILED",
      message: err instanceof Error ? err.message : "Failed to load Supabase overview.",
    });
  }
});

// --- 3. Users & Roles Management (Create Staff, Change Role, Ban/Unban Customer) ---
adminRouter.get("/users", async (_req: Request, res: Response) => {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("profiles").select("*").order("display_name");
  if (error) {
    res.status(500).json({ error: "DB_ERROR", message: error.message });
    return;
  }
  res.json({ users: data ?? [] });
});

adminRouter.post("/users", async (req: Request, res: Response) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  try {
    const db = getSupabaseAdmin();
    const {
      name,
      email,
      password,
      phone,
      nicNumber,
      address,
      role,
      hubId,
      employeeCode,
      ntcLicenseNo,
      licenseExpiryDate,
      companyName,
      brNumber,
      ntcPermitNo,
      emergencyPhone,
    } = parsed.data;

    // Resolve selected hub details when provisioning a Hub Operator so user_metadata & hub_memberships stay synced.
    let resolvedHub: { id: string; code: string; name: string } | null = null;
    if (role === "HUB_OPERATOR") {
      if (hubId) {
        const { data: h } = await db.from("hubs").select("id, code, name").eq("id", hubId).maybeSingle();
        if (h) resolvedHub = h;
      }
      if (!resolvedHub) {
        const { data: fallbackHub } = await db.from("hubs").select("id, code, name").order("code").limit(1).maybeSingle();
        if (fallbackHub) resolvedHub = fallbackHub;
      }
    }

    // 1. Provision staff login inside Supabase Auth (staff can change initial password via Forgot Password).
    const { data: createdAuth, error: authErr } = await db.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: {
        display_name: name.trim(),
        name: name.trim(),
        role,
        phone: phone.trim(),
        ...(resolvedHub
          ? { hubId: resolvedHub.id, hubCode: resolvedHub.code, hubName: resolvedHub.name }
          : {}),
        ...(role === "BUS_OPERATOR" && companyName
          ? { companyName: companyName.trim() }
          : {}),
      },
    });

    if (authErr || !createdAuth.user) {
      res.status(400).json({ error: "AUTH_CREATE_FAILED", message: authErr?.message || "Could not create user." });
      return;
    }

    // 2. Upsert authoritative role, OTP phone, NIC & VERIFIED status into public.profiles.
    const { data: profile, error: profErr } = await db
      .from("profiles")
      .upsert({
        id: createdAuth.user.id,
        display_name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        nic_number: nicNumber.trim(),
        address: address.trim(),
        role,
        active: true,
        verification_status: role === "CUSTOMER" ? "UNVERIFIED" : "VERIFIED",
        verified_by: role === "CUSTOMER" ? null : req.busboxUser?.id,
        verified_at: role === "CUSTOMER" ? null : new Date().toISOString(),
      })
      .select()
      .single();

    if (profErr) {
      res.status(500).json({ error: "PROFILE_CREATE_FAILED", message: profErr.message });
      return;
    }

    // 3. Persist full Sri Lankan government & licensing details in public.staff_registrations.
    if (role !== "CUSTOMER") {
      await db.from("staff_registrations").upsert({
        profile_id: profile.id,
        role,
        nic_number: nicNumber.trim(),
        otp_phone: phone.trim(),
        address: address.trim(),
        ntc_license_no: ntcLicenseNo?.trim() || null,
        license_expiry_date: licenseExpiryDate || null,
        employee_code: employeeCode?.trim() || null,
        company_name: companyName?.trim() || null,
        br_number: brNumber?.trim() || null,
        ntc_permit_no: ntcPermitNo?.trim() || null,
        emergency_phone: emergencyPhone?.trim() || null,
        created_by: req.busboxUser?.id,
      });
    }

    // 4. Optional role-specific assignments (Hub membership or Bus Operator company approval).
    if (role === "HUB_OPERATOR" && resolvedHub) {
      await db.from("hub_memberships").upsert(
        { hub_id: resolvedHub.id, operator_id: profile.id },
        { onConflict: "hub_id,operator_id" }
      );
    }
    if (role === "BUS_OPERATOR") {
      await db.from("bus_operators").upsert({
        profile_id: profile.id,
        company_name: companyName?.trim() || `${name.trim()} Travels`,
        registration_no: brNumber?.trim() || null,
        ntc_permit_no: ntcPermitNo?.trim() || null,
        phone: phone.trim(),
        approval_status: "APPROVED",
        approved_by: req.busboxUser?.id,
        approved_at: new Date().toISOString(),
      });
    }

    await writeAuditLog({
      actorId: req.busboxUser?.id,
      actorRole: "ADMIN",
      action: "PROVISION_STAFF_USER",
      entityType: "profile",
      entityId: profile.id,
      metadata: { email, role, nicNumber, phone, ntcLicenseNo, brNumber },
    });

    res.status(201).json({ user: profile });
  } catch (err) {
    res.status(500).json({ error: "CREATE_USER_FAILED", message: err instanceof Error ? err.message : "Error" });
  }
});

// --- 3b. Customer KYC Review (Admin approves or rejects newly registered customers) ---
adminRouter.patch("/customers/:id/verify", async (req: Request, res: Response) => {
  const parsed = verifyCustomerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const customerId = String(req.params.id);
  const db = getSupabaseAdmin();
  const { status, note } = parsed.data;

  const { data, error } = await db
    .from("profiles")
    .update({
      verification_status: status,
      verified_by: req.busboxUser?.id,
      verified_at: status === "VERIFIED" ? new Date().toISOString() : null,
    })
    .eq("id", customerId)
    .eq("role", "CUSTOMER")
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: "VERIFY_CUSTOMER_FAILED", message: error.message });
    return;
  }

  // Send a real notification into public.notifications so the customer sees their status update.
  const message =
    status === "VERIFIED"
      ? "Your BusBox account KYC has been approved by Admin. Your account is now Verified."
      : status === "REJECTED"
        ? `Your BusBox account verification was rejected${note ? `: ${note}` : ". Please re-submit clear NIC/BR documents."}`
        : "Your BusBox account verification status was reset to Unverified for review.";

  await db.from("notifications").insert({
    recipient_id: customerId,
    message,
  });

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: `CUSTOMER_${status}`,
    entityType: "profile",
    entityId: customerId,
    metadata: { status, note },
  });

  res.json({ customer: data });
});

adminRouter.patch("/users/:id", async (req: Request, res: Response) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const db = getSupabaseAdmin();
  const updates: Record<string, unknown> = {};
  if (parsed.data.role !== undefined) updates.role = parsed.data.role;
  if (parsed.data.active !== undefined) updates.active = parsed.data.active;
  if (parsed.data.banReason !== undefined) updates.ban_reason = parsed.data.banReason;

  const { data, error } = await db
    .from("profiles")
    .update(updates)
    .eq("id", req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: "UPDATE_FAILED", message: error.message });
    return;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: parsed.data.active === false ? "BAN_OR_SUSPEND_USER" : "UPDATE_USER",
    entityType: "profile",
    entityId: String(req.params.id),
    metadata: updates,
  });

  res.json({ user: data });
});

// --- 4. Hub Registration & Hub Operator Assignment ---
adminRouter.get("/hubs", async (_req: Request, res: Response) => {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("hubs").select("*").order("code");
  if (error) {
    res.status(500).json({ error: "DB_ERROR", message: error.message });
    return;
  }
  res.json({ hubs: data ?? [] });
});

adminRouter.post("/hubs", async (req: Request, res: Response) => {
  const parsed = createHubSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const db = getSupabaseAdmin();
  const {
    code,
    name,
    city,
    province,
    managerName,
    phone,
    dailyCapacity,
    managerEmail,
    managerPassword,
    managerNic,
    employeeCode,
  } = parsed.data;

  // 1. Register the new regional transfer hub in public.hubs.
  const { data: hub, error } = await db
    .from("hubs")
    .insert({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      city: city.trim(),
      province: province.trim(),
      manager_name: managerName.trim(),
      phone: phone.trim(),
      daily_capacity: dailyCapacity,
      status: "Active",
    })
    .select()
    .single();

  if (error || !hub) {
    res.status(400).json({ error: "HUB_CREATE_FAILED", message: error?.message || "Could not create hub." });
    return;
  }

  // 2. If Admin supplied Hub Operator credentials, provision their Supabase Auth login & hub_membership atomically.
  let provisionedOperator: Record<string, unknown> | null = null;
  if (managerEmail && managerPassword) {
    const cleanEmail = managerEmail.trim().toLowerCase();
    const { data: authCreated, error: authErr } = await db.auth.admin.createUser({
      email: cleanEmail,
      password: managerPassword,
      email_confirm: true,
      user_metadata: {
        display_name: managerName.trim(),
        name: managerName.trim(),
        role: "HUB_OPERATOR",
        phone: phone.trim(),
        hubId: hub.id,
        hubCode: hub.code,
        hubName: hub.name,
      },
    });

    if (authErr || !authCreated.user) {
      // Roll back the hub row so Admin does not end up with an orphan hub when email already exists.
      await db.from("hubs").delete().eq("id", hub.id);
      res.status(400).json({
        error: "HUB_OPERATOR_AUTH_FAILED",
        message: authErr?.message || "Could not create Hub Operator login account.",
      });
      return;
    }

    const { data: prof, error: profErr } = await db
      .from("profiles")
      .upsert({
        id: authCreated.user.id,
        display_name: managerName.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        nic_number: managerNic?.trim() || "Verified on file",
        address: `${city.trim()}, ${province.trim()}`,
        role: "HUB_OPERATOR",
        active: true,
        verification_status: "VERIFIED",
        verified_by: req.busboxUser?.id,
        verified_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (profErr) {
      await db.auth.admin.deleteUser(authCreated.user.id).catch(() => {});
      await db.from("hubs").delete().eq("id", hub.id);
      res.status(500).json({ error: "HUB_OPERATOR_PROFILE_FAILED", message: profErr.message });
      return;
    }

    await db.from("staff_registrations").upsert({
      profile_id: authCreated.user.id,
      role: "HUB_OPERATOR",
      nic_number: managerNic?.trim() || "Verified on file",
      otp_phone: phone.trim(),
      address: `${city.trim()}, ${province.trim()}`,
      employee_code: employeeCode?.trim() || `EMP-${hub.code}`,
      created_by: req.busboxUser?.id,
    });

    await db.from("hub_memberships").upsert(
      { hub_id: hub.id, operator_id: authCreated.user.id },
      { onConflict: "hub_id,operator_id" }
    );

    provisionedOperator = prof;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: provisionedOperator ? "REGISTER_HUB_WITH_OPERATOR" : "REGISTER_HUB",
    entityType: "hub",
    entityId: hub.id,
    metadata: { code: hub.code, name: hub.name, managerEmail: managerEmail || null },
  });

  res.status(201).json({ hub, operator: provisionedOperator });
});

adminRouter.post("/hubs/:hubId/operators", async (req: Request, res: Response) => {
  const parsed = assignHubOperatorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("hub_memberships")
    .upsert({ hub_id: req.params.hubId, operator_id: parsed.data.operatorId })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: "ASSIGN_FAILED", message: error.message });
    return;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: "ASSIGN_HUB_OPERATOR",
    entityType: "hub_membership",
    entityId: data.id,
    metadata: { hubId: req.params.hubId, operatorId: parsed.data.operatorId },
  });

  res.status(201).json({ membership: data });
});

// --- 5. Bus Operator Approval, Buses & Routes ---
adminRouter.get("/bus-operators", async (_req: Request, res: Response) => {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("bus_operators").select("*").order("created_at", { ascending: false });
  if (error) {
    res.status(500).json({ error: "DB_ERROR", message: error.message });
    return;
  }
  res.json({ busOperators: data ?? [] });
});

adminRouter.patch("/bus-operators/:id", async (req: Request, res: Response) => {
  const schema = z.object({ approvalStatus: z.enum(["PENDING", "APPROVED", "SUSPENDED"]) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("bus_operators")
    .update({
      approval_status: parsed.data.approvalStatus,
      approved_by: req.busboxUser?.id,
      approved_at: parsed.data.approvalStatus === "APPROVED" ? new Date().toISOString() : null,
    })
    .eq("id", req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: "UPDATE_FAILED", message: error.message });
    return;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: "UPDATE_BUS_OPERATOR_APPROVAL",
    entityType: "bus_operator",
    entityId: String(req.params.id),
    metadata: { approvalStatus: parsed.data.approvalStatus },
  });

  res.json({ busOperator: data });
});

adminRouter.post("/buses", async (req: Request, res: Response) => {
  const parsed = createBusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const db = getSupabaseAdmin();
  const operatorId = parsed.data.operatorId || req.busboxUser!.id;
  const { data, error } = await db
    .from("buses")
    .insert({
      operator_id: operatorId,
      plate_number: parsed.data.plateNumber.trim().toUpperCase(),
      parcel_capacity: parsed.data.parcelCapacity,
    })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: "BUS_CREATE_FAILED", message: error.message });
    return;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: "REGISTER_BUS",
    entityType: "bus",
    entityId: data.id,
    metadata: { plateNumber: data.plate_number },
  });

  res.status(201).json({ bus: data });
});

adminRouter.post("/routes", async (req: Request, res: Response) => {
  const parsed = createRouteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const db = getSupabaseAdmin();
  const operatorId = parsed.data.operatorId || req.busboxUser!.id;
  const { data: route, error: routeErr } = await db
    .from("routes")
    .insert({ operator_id: operatorId, name: parsed.data.name.trim() })
    .select()
    .single();

  if (routeErr || !route) {
    res.status(400).json({ error: "ROUTE_CREATE_FAILED", message: routeErr?.message || "Failed" });
    return;
  }

  // Insert ordered stops matching route_stops constraints (hub_id XOR roadside_name).
  const stopRows = parsed.data.stops.map((stopName, index) => ({
    route_id: route.id,
    position: index + 1,
    roadside_name: stopName.trim(),
  }));
  await db.from("route_stops").insert(stopRows);

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: "CREATE_ROUTE",
    entityType: "route",
    entityId: route.id,
    metadata: { name: route.name, stopCount: stopRows.length },
  });

  res.status(201).json({ route, stops: stopRows });
});

// --- 6. Pricing Rules ---
adminRouter.get("/pricing", async (_req: Request, res: Response) => {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("pricing_rules").select("*").eq("code", "DEFAULT").maybeSingle();
  if (error) {
    res.status(500).json({ error: "DB_ERROR", message: error.message });
    return;
  }
  res.json({ pricing: data });
});

adminRouter.put("/pricing", async (req: Request, res: Response) => {
  const parsed = updatePricingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("pricing_rules")
    .upsert(
      {
        code: "DEFAULT",
        base_fare_minor: toMinor(parsed.data.baseFareLkr),
        rate_per_kg_minor: toMinor(parsed.data.ratePerKgLkr),
        transfer_hub_fee_minor: toMinor(parsed.data.transferHubFeeLkr),
        roadside_pickup_fee_minor: toMinor(parsed.data.roadsidePickupFeeLkr),
        cod_commission_bps: Math.round(parsed.data.codCommissionPercent * 100),
        conductor_share_bps: Math.round(parsed.data.conductorSharePercent * 100),
        active: true,
        updated_by: req.busboxUser?.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "code" }
    )
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: "PRICING_UPDATE_FAILED", message: error.message });
    return;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: "UPDATE_PRICING_RULES",
    entityType: "pricing_rules",
    entityId: data.id,
    metadata: parsed.data,
  });

  res.json({ pricing: data });
});

// --- 7. Server-Side Idempotent Payment Verification (Stage 02 Core Requirement!) ---
// Replaying the same (provider, providerReference) or already-paid orderId returns the existing
// confirmed parcel without creating duplicate bookings.
adminRouter.post("/payments/verify", async (req: Request, res: Response) => {
  const parsed = verifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  try {
    const db = getSupabaseAdmin();
    const { orderId, provider, providerReference, amountMinor } = parsed.data;

    // 1. Check for idempotent replay by (provider, provider_reference).
    const { data: existingAttempt } = await db
      .from("payment_attempts")
      .select("id, order_id, status")
      .eq("provider", provider)
      .eq("provider_reference", providerReference)
      .maybeSingle();

    const { data: order, error: orderErr } = await db
      .from("orders")
      .select("id, parcel_id, origin_hub_id, destination_hub_id, sender_name, receiver_name, amount_minor, status")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      res.status(404).json({ error: "ORDER_NOT_FOUND", message: "Pending order not found." });
      return;
    }

    // If order is already confirmed with a parcel, return idempotently (NEVER create a second booking!).
    if (order.status === "PAID" && order.parcel_id) {
      res.json({
        idempotentReplay: true,
        orderId: order.id,
        bookingNumber: order.parcel_id,
        status: "PAID",
      });
      return;
    }

    if (Number(order.amount_minor) !== amountMinor) {
      res.status(400).json({
        error: "AMOUNT_MISMATCH",
        message: `Expected amount_minor ${order.amount_minor}, received ${amountMinor}.`,
      });
      return;
    }

    // 2. Record verified payment attempt (protected by UNIQUE(provider, provider_reference) + one_verified_payment).
    if (!existingAttempt) {
      const { error: payErr } = await db.from("payment_attempts").insert({
        order_id: order.id,
        provider,
        provider_reference: providerReference,
        amount_minor: amountMinor,
        status: "VERIFIED",
      });
      if (payErr) {
        res.status(409).json({ error: "PAYMENT_CONFLICT", message: payErr.message });
        return;
      }
    }

    // 3. Resolve origin/destination hub codes and issue a single confirmed booking number.
    const { data: hubRows } = await db
      .from("hubs")
      .select("id, code")
      .in("id", [order.origin_hub_id, order.destination_hub_id]);
    const originCode = hubRows?.find((h) => h.id === order.origin_hub_id)?.code || "CMB-01";
    const destCode = hubRows?.find((h) => h.id === order.destination_hub_id)?.code || "JAF-01";

    const bookingNumber = `BBX-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;

    const { error: parcelErr } = await db.from("parcels").insert({
      id: bookingNumber,
      booking_number: bookingNumber,
      sender_name: order.sender_name,
      receiver_name: order.receiver_name,
      origin_hub: originCode,
      destination_hub: destCode,
      handover_status: "BOOKED",
      parcel_status: "BOOKED",
      source: "customer",
      list_type: "hub",
    });

    if (parcelErr) {
      res.status(500).json({ error: "PARCEL_CREATE_FAILED", message: parcelErr.message });
      return;
    }

    // 4. Link order to confirmed parcel and publish initial customer-visible timeline event.
    await db.from("orders").update({ status: "PAID", parcel_id: bookingNumber }).eq("id", order.id);
    await db.from("parcel_events").insert({
      parcel_id: bookingNumber,
      title: "Booking Confirmed & Payment Verified",
      hub_code: originCode,
      status: "BOOKED",
    });

    await writeAuditLog({
      actorId: req.busboxUser?.id,
      actorRole: "ADMIN",
      action: "VERIFY_PAYMENT_AND_ISSUE_BOOKING",
      entityType: "order",
      entityId: order.id,
      metadata: { bookingNumber, provider, providerReference, amountMinor },
    });

    res.status(201).json({
      idempotentReplay: false,
      orderId: order.id,
      bookingNumber,
      status: "PAID",
    });
  } catch (err) {
    res.status(500).json({ error: "VERIFY_PAYMENT_FAILED", message: err instanceof Error ? err.message : "Error" });
  }
});

// --- 8. Settlements, Incidents & Audit Logs ---
adminRouter.post("/settlements/:id/pay", async (req: Request, res: Response) => {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("settlements")
    .update({
      status: "PAID",
      settled_by: req.busboxUser?.id,
      settled_at: new Date().toISOString(),
    })
    .eq("id", req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: "SETTLEMENT_FAILED", message: error.message });
    return;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: "SETTLE_PAYOUT",
    entityType: "settlement",
    entityId: String(req.params.id),
    metadata: { reference: data.reference, amountMinor: data.amount_minor },
  });

  res.json({ settlement: data });
});

adminRouter.patch("/incidents/:kind/:id/resolve", async (req: Request, res: Response) => {
  const kind = String(req.params.kind);
  const id = String(req.params.id);
  const db = getSupabaseAdmin();
  let errorMsg: string | null = null;

  if (kind === "complaint") {
    const { error } = await db.from("complaints").update({ status: "Resolved" }).eq("id", id);
    errorMsg = error?.message ?? null;
  } else if (kind === "breakdown") {
    const { error } = await db
      .from("breakdown_reports")
      .update({ resolved_at: new Date().toISOString() })
      .eq("id", id);
    errorMsg = error?.message ?? null;
  } else if (kind === "exception") {
    const { error } = await db
      .from("exceptions")
      .update({ resolved_at: new Date().toISOString() })
      .eq("id", id);
    errorMsg = error?.message ?? null;
  } else {
    res.status(400).json({ error: "INVALID_INCIDENT_KIND" });
    return;
  }

  if (errorMsg) {
    res.status(400).json({ error: "RESOLVE_FAILED", message: errorMsg });
    return;
  }

  await writeAuditLog({
    actorId: req.busboxUser?.id,
    actorRole: "ADMIN",
    action: "RESOLVE_INCIDENT",
    entityType: kind,
    entityId: id,
  });

  res.json({ ok: true, kind, id, status: "Resolved" });
});

adminRouter.get("/audit-logs", async (_req: Request, res: Response) => {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    res.status(500).json({ error: "DB_ERROR", message: error.message });
    return;
  }
  res.json({ auditLogs: data ?? [] });
});
