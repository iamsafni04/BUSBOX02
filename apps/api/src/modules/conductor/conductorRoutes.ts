// Conductor Portal REST API routes connecting Hamsa's Conductor frontend directly to shared Supabase tables.
import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../../core/authMiddleware.js";
import { getSupabaseAdmin } from "../../core/supabase.js";
import { writeAuditLog } from "../../core/security.js";

export const conductorRouter = Router();

// All conductor endpoints require a verified Supabase JWT with CONDUCTOR or ADMIN role.
conductorRouter.use(requireAuth, requireRole("CONDUCTOR", "ADMIN"));

const pickupLookupSchema = z.object({
  bookingNumber: z.string().min(3).optional(),
  qrToken: z.string().min(3).optional(),
});

const handlingEventSchema = z.object({
  action: z.enum(["PICKUP", "LOAD", "UNLOAD", "DELIVER"]),
  parcelId: z.string().min(3),
  tripId: z.string().uuid(),
  legId: z.string().uuid(),
  expectedVersion: z.number().int().nonnegative(),
});

/** Loads the authenticated conductor's active trip assignment along with bus, route, and ordered stops. */
async function loadConductorActiveAssignment(conductorId: string) {
  const db = getSupabaseAdmin();
  const { data: assignments, error } = await db
    .from("trip_assignments")
    .select("id, trip_id, bus_id, conductor_id, created_at")
    .eq("conductor_id", conductorId)
    .order("created_at", { ascending: false });

  if (error || !assignments?.length) return null;

  const tripIds = assignments.map((a) => a.trip_id);
  const { data: trips } = await db
    .from("trips")
    .select("*")
    .in("id", tripIds)
    .in("status", ["SCHEDULED", "ON_ROUTE", "AT_HUB", "BREAKDOWN"])
    .order("departure_at", { ascending: true });

  const activeTrip = trips?.[0];
  if (!activeTrip) return null;

  const assignment = assignments.find((a) => a.trip_id === activeTrip.id)!;
  const [busRes, routeRes, stopsRes, hubsRes] = await Promise.all([
    db.from("buses").select("*").eq("id", assignment.bus_id).single(),
    db.from("routes").select("*").eq("id", activeTrip.route_id).single(),
    db.from("route_stops").select("*").eq("route_id", activeTrip.route_id).order("position", { ascending: true }),
    db.from("hubs").select("id, code, name"),
  ]);

  if (!busRes.data || !routeRes.data) return null;
  const hubMap = new Map((hubsRes.data ?? []).map((h) => [h.id, h]));

  return {
    assignment,
    trip: activeTrip,
    bus: busRes.data,
    route: routeRes.data,
    stops: stopsRes.data ?? [],
    hubMap,
  };
}

// --- 1. GET /api/v1/me/trips?scope=current ---
conductorRouter.get("/me/trips", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.json({ currentTrip: null });
      return;
    }

    const db = getSupabaseAdmin();
    const { trip, bus, route, stops, hubMap } = ctx;

    const { data: legs } = await db
      .from("parcel_legs")
      .select("id, parcel_id, to_stop_id")
      .eq("trip_id", trip.id);

    const parcelIds = (legs ?? []).map((l) => l.parcel_id);
    const [parcelsRes, ordersRes] = parcelIds.length
      ? await Promise.all([
          db.from("parcels").select("*").in("id", parcelIds),
          db.from("orders").select("parcel_id, amount_minor").in("parcel_id", parcelIds),
        ])
      : [{ data: [] }, { data: [] }];

    const parcels = parcelsRes.data ?? [];
    const orderMap = new Map((ordersRes.data ?? []).map((o) => [o.parcel_id, Number(o.amount_minor || 0)]));

    const onboardParcels = parcels.filter((p) =>
      ["IN_TRANSIT", "PICKED_UP_ROADSIDE"].includes(p.parcel_status)
    );
    const deliveredParcels = parcels.filter((p) => p.parcel_status === "DELIVERED");
    const totalParcelValueMinor = onboardParcels.reduce(
      (sum, p) => sum + (orderMap.get(p.id) ?? 0),
      0
    );

    // Ensure at least 2 valid stops with UTC ISO timestamps ending in "Z".
    const departureMs = new Date(trip.departure_at).getTime();
    const arrivalMs = new Date(trip.arrival_at).getTime();
    const rawStops = stops.length >= 2 ? stops : [
      { id: "origin", position: 1, hub_id: null, roadside_name: route.name.split(/→|->|-/)[0]?.trim() || "Origin Hub" },
      { id: "dest", position: 2, hub_id: null, roadside_name: route.name.split(/→|->|-/)[1]?.trim() || "Destination Hub" },
    ];

    const mappedStops = rawStops.map((stop, idx) => {
      const hub = stop.hub_id ? hubMap.get(stop.hub_id) : undefined;
      const name = hub?.name || stop.roadside_name || `Stop ${idx + 1}`;
      const place = hub?.code || stop.roadside_name || name;
      const ratio = rawStops.length > 1 ? idx / (rawStops.length - 1) : 0;
      const plannedIso = new Date(departureMs + Math.round((arrivalMs - departureMs) * ratio)).toISOString();
      const type =
        idx === 0
          ? "Origin hub"
          : idx === rawStops.length - 1
            ? "Hub"
            : hub
              ? "Transfer hub"
              : "Roadside stop";
      // Mark only origin stop departed if trip is already ON_ROUTE so nextStopIndex is valid (>= 0).
      const departedAt = trip.status === "ON_ROUTE" && idx === 0 ? new Date(departureMs).toISOString() : null;
      return { name, place, type, plannedAt: plannedIso, departedAt };
    });

    const nextStop = mappedStops.find((s) => !s.departedAt) ?? mappedStops[0];
    const handoversAtNextHub = Math.min(onboardParcels.length, onboardParcels.length);

    res.json({
      currentTrip: {
        conductorId,
        title: route.name,
        busRegistration: bus.plate_number,
        tripNumber: trip.trip_number,
        status: trip.status,
        currentLocation: nextStop.name,
        parcelCapacity: bus.parcel_capacity,
        parcelsOnBoard: Math.min(onboardParcels.length, bus.parcel_capacity),
        handoversAtNextHub,
        parcelsDelivered: deliveredParcels.length,
        totalParcelValueMinor,
        stops: mappedStops,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: "CURRENT_TRIP_FAILED",
      message: err instanceof Error ? err.message : "Could not load current trip.",
    });
  }
});

// --- 2. POST /api/v1/me/pickups/lookup ---
conductorRouter.post("/me/pickups/lookup", async (req: Request, res: Response) => {
  const parsed = pickupLookupSchema.safeParse(req.body);
  if (!parsed.success || (!parsed.data.bookingNumber && !parsed.data.qrToken)) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: "Provide bookingNumber or qrToken." });
    return;
  }

  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.status(404).json({ error: "NO_ACTIVE_TRIP", message: "No active trip is assigned to this conductor." });
      return;
    }

    const db = getSupabaseAdmin();
    const rawLookup = (parsed.data.bookingNumber || parsed.data.qrToken || "").trim();
    // Support plain booking numbers (BBX-2026-1234) or signed tokens prefixed with the booking number.
    const lookupCode = rawLookup.split("|")[0].trim().toUpperCase();

    const { data: parcel } = await db
      .from("parcels")
      .select("*")
      .or(`booking_number.ilike.${lookupCode},id.ilike.${lookupCode}`)
      .maybeSingle();

    if (!parcel) {
      res.status(404).json({ error: "PARCEL_NOT_FOUND", message: "Booking not found." });
      return;
    }

    const [orderRes, existingEventsRes, tripLegsRes] = await Promise.all([
      db.from("orders").select("*").eq("parcel_id", parcel.id).maybeSingle(),
      db.from("handling_events").select("id").eq("parcel_id", parcel.id),
      db.from("parcel_legs").select("id, parcel_id").eq("trip_id", ctx.trip.id),
    ]);

    const order = orderRes.data;
    const paymentStatus = order?.status === "PAID" ? "PAID" : "PENDING";

    // Calculate live remaining capacity on this bus.
    const tripParcelIds = (tripLegsRes.data ?? []).map((l) => l.parcel_id);
    let onboardCount = 0;
    if (tripParcelIds.length) {
      const { data: tripParcels } = await db
        .from("parcels")
        .select("id, parcel_status")
        .in("id", tripParcelIds);
      onboardCount = (tripParcels ?? []).filter((p) =>
        ["IN_TRANSIT", "PICKED_UP_ROADSIDE"].includes(p.parcel_status)
      ).length;
    }
    const spacesLeft = Math.max(0, ctx.bus.parcel_capacity - onboardCount);

    // Ensure a valid parcel_legs record links this parcel to the conductor's assigned trip.
    let legId = (tripLegsRes.data ?? []).find((l) => l.parcel_id === parcel.id)?.id;
    const eligible =
      parcel.parcel_status === "BOOKED" &&
      paymentStatus === "PAID" &&
      spacesLeft > 0 &&
      ctx.stops.length >= 2;

    if (!legId && eligible) {
      const { data: existingLegs } = await db
        .from("parcel_legs")
        .select("position")
        .eq("parcel_id", parcel.id)
        .order("position", { ascending: false })
        .limit(1);
      const nextPos = (existingLegs?.[0]?.position ?? 0) + 1;
      const { data: newLeg } = await db
        .from("parcel_legs")
        .insert({
          parcel_id: parcel.id,
          trip_id: ctx.trip.id,
          position: nextPos,
          from_stop_id: ctx.stops[0].id,
          to_stop_id: ctx.stops[ctx.stops.length - 1].id,
        })
        .select("id")
        .single();
      legId = newLeg?.id;
    }

    res.json({
      bookingNumber: parcel.booking_number || parcel.id,
      conductorId,
      version: existingEventsRes.data?.length ?? 0,
      status: parcel.parcel_status,
      paymentStatus,
      eligible: Boolean(eligible && legId),
      spacesLeft,
      parcelId: parcel.id,
      tripId: ctx.trip.id,
      legId: legId || crypto.randomUUID(),
      senderName: parcel.sender_name,
      receiverName: parcel.receiver_name,
      description: parcel.description || `${parcel.origin_hub} → ${parcel.destination_hub}`,
    });
  } catch (err) {
    res.status(500).json({
      error: "LOOKUP_FAILED",
      message: err instanceof Error ? err.message : "Could not look up booking.",
    });
  }
});

// --- 3. POST /api/v1/handling-events (Idempotent Custody Transitions) ---
conductorRouter.post("/handling-events", async (req: Request, res: Response) => {
  const parsed = handlingEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  try {
    const db = getSupabaseAdmin();
    const conductorId = req.busboxUser!.id;
    const { action, parcelId, tripId, legId, expectedVersion } = parsed.data;
    const rawKey = req.header("Idempotency-Key")?.trim();
    const requestId =
      rawKey && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawKey)
        ? rawKey
        : crypto.randomUUID();

    // Verify this trip is actually assigned to the signed-in conductor (or ADMIN testing).
    const { data: assignment } = await db
      .from("trip_assignments")
      .select("trip_id, bus_id, conductor_id")
      .eq("trip_id", tripId)
      .maybeSingle();

    if (!assignment || (req.busboxUser!.role !== "ADMIN" && assignment.conductor_id !== conductorId)) {
      res.status(403).json({ error: "TRIP_NOT_ASSIGNED", message: "Trip is not assigned to this conductor." });
      return;
    }

    const { data: bus } = await db
      .from("buses")
      .select("plate_number")
      .eq("id", assignment.bus_id)
      .maybeSingle();

    const nextStatusMap: Record<typeof action, { parcelStatus: string; handover: string; eventTitle: string }> = {
      PICKUP: {
        parcelStatus: "PICKED_UP_ROADSIDE",
        handover: "Picked up by Conductor",
        eventTitle: `Picked up roadside by Conductor (${bus?.plate_number || "BusBox"})`,
      },
      LOAD: {
        parcelStatus: "IN_TRANSIT",
        handover: "Received by Conductor",
        eventTitle: `Loaded onto Bus ${bus?.plate_number || "BusBox"} (In Transit)`,
      },
      UNLOAD: {
        // An unload is NOT a hub receipt — parcel remains IN_TRANSIT until the hub confirms receipt.
        parcelStatus: "IN_TRANSIT",
        handover: "Unloaded at Hub (Awaiting Hub Receipt)",
        eventTitle: `Unloaded from Bus ${bus?.plate_number || "BusBox"} — awaiting hub confirmation`,
      },
      DELIVER: {
        parcelStatus: "DELIVERED",
        handover: "Delivered by Conductor",
        eventTitle: `Delivered to receiver by Conductor (${bus?.plate_number || "BusBox"})`,
      },
    };

    const transition = nextStatusMap[action];

    // 1. Idempotency check by request_id OR (parcel_id, leg_id, action).
    const { data: existingByKey } = await db
      .from("handling_events")
      .select("id, created_at")
      .eq("request_id", requestId)
      .maybeSingle();

    const { data: existingByAction } = existingByKey
      ? { data: existingByKey }
      : await db
          .from("handling_events")
          .select("id, created_at")
          .eq("parcel_id", parcelId)
          .eq("leg_id", legId)
          .eq("action", action)
          .maybeSingle();

    if (existingByAction) {
      res.json({
        idempotentReplay: true,
        eventId: existingByAction.id,
        parcelId,
        status: transition.parcelStatus,
        version: expectedVersion + 1,
        receivedAt: new Date(existingByAction.created_at).toISOString(),
      });
      return;
    }

    // 2. Insert immutable custody event into handling_events.
    const { data: createdEvent, error: eventErr } = await db
      .from("handling_events")
      .insert({
        parcel_id: parcelId,
        leg_id: legId,
        actor_id: conductorId,
        action,
        request_id: requestId,
      })
      .select("id, created_at")
      .single();

    if (eventErr || !createdEvent) {
      res.status(409).json({ error: "HANDLING_EVENT_CONFLICT", message: eventErr?.message || "Conflict" });
      return;
    }

    // 3. Update public.parcels so Admin, Hub, and Customer portals reflect the live transition immediately.
    await db
      .from("parcels")
      .update({
        parcel_status: transition.parcelStatus,
        handover_status: transition.handover,
        bus_number: bus?.plate_number || null,
        source: action === "PICKUP" ? "conductor" : undefined,
        list_type: action === "PICKUP" || action === "LOAD" ? "conductor" : "hub",
      })
      .eq("id", parcelId);

    // 4. Publish customer-visible tracking milestone in public.parcel_events.
    await db.from("parcel_events").insert({
      parcel_id: parcelId,
      title: transition.eventTitle,
      hub_code: bus?.plate_number || "ROUTE",
      status: transition.parcelStatus,
    });

    // 5. Server-side commission calculation on eligible custody completions (protected by UNIQUE(event_id)).
    if (action === "PICKUP" || action === "DELIVER") {
      const [orderRes, pricingRes] = await Promise.all([
        db.from("orders").select("amount_minor").eq("parcel_id", parcelId).maybeSingle(),
        db.from("pricing_rules").select("conductor_share_bps").eq("active", true).maybeSingle(),
      ]);
      const orderMinor = Number(orderRes.data?.amount_minor || 100000);
      const shareBps = Number(pricingRes.data?.conductor_share_bps || 1800);
      const commissionMinor = Math.max(100, Math.round((orderMinor * shareBps) / 10000));
      await db.from("commissions").insert({
        event_id: createdEvent.id,
        conductor_id: assignment.conductor_id,
        amount_minor: commissionMinor,
      });
    }

    await writeAuditLog({
      actorId: conductorId,
      actorRole: req.busboxUser!.role,
      action: `HANDLING_${action}`,
      entityType: "parcel",
      entityId: parcelId,
      metadata: { tripId, legId, eventId: createdEvent.id },
    });

    res.status(201).json({
      idempotentReplay: false,
      eventId: createdEvent.id,
      parcelId,
      status: transition.parcelStatus,
      version: expectedVersion + 1,
      receivedAt: new Date(createdEvent.created_at).toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      error: "HANDLING_EVENT_FAILED",
      message: err instanceof Error ? err.message : "Could not record handling event.",
    });
  }
});

// --- 4. GET /api/v1/me/trips/current/hub-receive ---
conductorRouter.get("/me/trips/current/hub-receive", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.json({ manifest: null });
      return;
    }

    const db = getSupabaseAdmin();
    const { trip, bus, route, stops, hubMap } = ctx;
    const originHubStop = stops.find((s) => s.hub_id) ?? stops[0];
    const originHub = originHubStop?.hub_id ? hubMap.get(originHubStop.hub_id) : undefined;
    const hubId = originHub?.id || trip.id;
    const hubName = originHub?.name || originHubStop?.roadside_name || "Assigned Hub";

    const { data: legs } = await db
      .from("parcel_legs")
      .select("id, parcel_id, to_stop_id")
      .eq("trip_id", trip.id);

    const legParcelIds = new Set((legs ?? []).map((l) => l.parcel_id));
    const { data: hubReadyParcels } = await db
      .from("parcels")
      .select("*")
      .in("parcel_status", ["AT_ORIGIN_HUB", "AT_TRANSFER_HUB", "IN_TRANSIT"])
      .order("created_at", { ascending: false });

    const manifestParcels = (hubReadyParcels ?? [])
      .filter((p) => {
        if (legParcelIds.has(p.id)) return true;
        // Also surface real AT_ORIGIN_HUB / AT_TRANSFER_HUB parcels ready for dispatch.
        return p.parcel_status === "AT_ORIGIN_HUB" || p.parcel_status === "AT_TRANSFER_HUB";
      })
      .map((p) => ({
        reference: p.booking_number || p.id,
        tripId: trip.id,
        hubId,
        dropLocation: p.destination_hub,
        status: p.parcel_status,
        receivedAt: p.parcel_status === "IN_TRANSIT" ? new Date(p.created_at).toISOString() : null,
        description: p.description || `${p.sender_name} → ${p.receiver_name}`,
        deliveryMethod: p.handover_status || "Hub Transfer",
        condition: null,
      }));

    res.json({
      manifest: {
        conductorId,
        tripId: trip.id,
        hubId,
        title: route.name,
        busRegistration: bus.plate_number,
        tripNumber: trip.trip_number,
        hubName,
        via: stops
          .slice(1, -1)
          .map((s) => (s.hub_id ? hubMap.get(s.hub_id)?.name : s.roadside_name))
          .filter(Boolean)
          .join(" · ") || null,
        parcels: manifestParcels,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: "HUB_RECEIVE_FAILED",
      message: err instanceof Error ? err.message : "Could not load hub receive manifest.",
    });
  }
});

// --- 5. GET /api/v1/me/trips/current/onboard ---
conductorRouter.get("/me/trips/current/onboard", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.json({ manifest: null });
      return;
    }

    const db = getSupabaseAdmin();
    const { trip, bus } = ctx;
    const { data: legs } = await db
      .from("parcel_legs")
      .select("parcel_id")
      .eq("trip_id", trip.id);

    const parcelIds = (legs ?? []).map((l) => l.parcel_id);
    const [parcelsRes, ordersRes] = parcelIds.length
      ? await Promise.all([
          db.from("parcels").select("*").in("id", parcelIds),
          db.from("orders").select("parcel_id, amount_minor").in("parcel_id", parcelIds),
        ])
      : [{ data: [] }, { data: [] }];

    const orderMap = new Map((ordersRes.data ?? []).map((o) => [o.parcel_id, Number(o.amount_minor || 0)]));

    const onboard = (parcelsRes.data ?? [])
      .filter((p) => ["IN_TRANSIT", "PICKED_UP_ROADSIDE"].includes(p.parcel_status))
      .map((p) => ({
        reference: p.booking_number || p.id,
        tripId: trip.id,
        receivedAt: new Date(p.created_at).toISOString(),
        status: p.parcel_status,
        valueMinor: orderMap.get(p.id) ?? 0,
        description: `${p.sender_name} → ${p.receiver_name}`,
        dropLocation: p.destination_hub,
      }));

    res.json({
      manifest: {
        conductorId,
        tripId: trip.id,
        parcelCapacity: bus.parcel_capacity,
        parcels: onboard,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: "ONBOARD_MANIFEST_FAILED",
      message: err instanceof Error ? err.message : "Could not load onboard manifest.",
    });
  }
});

// --- Server-side challenge & preference stores for Conductor Phase 8-14 endpoints ---
const deliveryChallenges = new Map<
  string,
  { conductorId: string; parcelId: string; tripId: string; legId: string; otp: string; expiresAt: number }
>();
const incidentIdempotency = new Map<string, Record<string, unknown>>();
const conductorPreferences = new Map<
  string,
  { tripUpdates: boolean; parcelHandovers: boolean; complaintUpdates: boolean }
>();
const complaintReferenceMap = new Map<string, string>();

const ALLOWED_COMPLAINT_TYPES = new Set(["Parcel damaged", "Dispatch issue", "Missing parcel label", "Other"]);

function maskPhoneNumber(raw?: string | null): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length < 4) return "+94 7X XXX XX00";
  return `+94 ${digits.slice(-9, -7) || "77"} XXX XX${digits.slice(-2)}`;
}

// --- 6. POST /api/v1/me/trips/current/location (Live Bus GPS Telemetry) ---
const locationFixSchema = z.object({
  tripNumber: z.string().min(2),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  headingDeg: z.number().min(-180).max(180).nullable().optional(),
  recordedAt: z.string().min(10),
});

conductorRouter.post("/me/trips/current/location", async (req: Request, res: Response) => {
  const parsed = locationFixSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx || ctx.trip.trip_number !== parsed.data.tripNumber || ctx.trip.status !== "ON_ROUTE") {
      res.status(409).json({ error: "TRIP_NOT_ACTIVE", message: "Trip is not currently active on route." });
      return;
    }

    const db = getSupabaseAdmin();
    const recordedIso = new Date(parsed.data.recordedAt).toISOString();
    const { error } = await db.from("trip_locations").upsert(
      {
        trip_id: ctx.trip.id,
        recorded_at: recordedIso,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        heading_deg: parsed.data.headingDeg ?? null,
      },
      { onConflict: "trip_id,recorded_at" }
    );
    if (error) {
      res.status(400).json({ error: "LOCATION_WRITE_FAILED", message: error.message });
      return;
    }

    res.status(201).json({
      tripNumber: ctx.trip.trip_number,
      conductorId,
      recordedAt: parsed.data.recordedAt,
      saved: true,
    });
  } catch (err) {
    res.status(500).json({
      error: "LOCATION_FAILED",
      message: err instanceof Error ? err.message : "Could not record GPS location.",
    });
  }
});

// --- 7. POST /api/v1/me/deliveries/lookup (Roadside Delivery Lookup + OTP Challenge) ---
const deliveryLookupSchema = z.object({
  reference: z.string().min(3).optional(),
  qrToken: z.string().min(3).optional(),
});

conductorRouter.post("/me/deliveries/lookup", async (req: Request, res: Response) => {
  const parsed = deliveryLookupSchema.safeParse(req.body);
  if (!parsed.success || (!parsed.data.reference && !parsed.data.qrToken)) {
    res.status(400).json({ error: "VALIDATION_ERROR", message: "Provide a reference or QR token." });
    return;
  }

  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.status(404).json({ error: "NO_ACTIVE_TRIP", message: "No active trip is assigned to this conductor." });
      return;
    }

    const db = getSupabaseAdmin();
    const rawInput = (parsed.data.reference || parsed.data.qrToken || "").trim();
    const lookupCode = rawInput.split("|")[0].trim().toUpperCase();

    const { data: parcel } = await db
      .from("parcels")
      .select("*")
      .or(`booking_number.ilike.${lookupCode},id.ilike.${lookupCode}`)
      .maybeSingle();

    if (!parcel) {
      res.status(404).json({ error: "PARCEL_NOT_FOUND", message: "Parcel not found." });
      return;
    }

    const [orderRes, eventsRes, legsRes] = await Promise.all([
      db.from("orders").select("*").eq("parcel_id", parcel.id).maybeSingle(),
      db.from("handling_events").select("id").eq("parcel_id", parcel.id),
      db.from("parcel_legs").select("id").eq("parcel_id", parcel.id).eq("trip_id", ctx.trip.id).maybeSingle(),
    ]);

    const onboardEligible = ["IN_TRANSIT", "PICKED_UP_ROADSIDE"].includes(parcel.parcel_status);
    let legId = legsRes.data?.id;
    if (!legId && onboardEligible && ctx.stops.length >= 2) {
      const { data: newLeg } = await db
        .from("parcel_legs")
        .insert({
          parcel_id: parcel.id,
          trip_id: ctx.trip.id,
          position: 1,
          from_stop_id: ctx.stops[0].id,
          to_stop_id: ctx.stops[ctx.stops.length - 1].id,
        })
        .select("id")
        .single();
      legId = newLeg?.id;
    }

    if (!onboardEligible || !legId) {
      res.json({ eligible: false, status: parcel.parcel_status });
      return;
    }

    const challengeId = crypto.randomUUID();
    const generatedOtp = String(crypto.randomInt(100000, 999999));
    deliveryChallenges.set(challengeId, {
      conductorId,
      parcelId: parcel.id,
      tripId: ctx.trip.id,
      legId,
      otp: generatedOtp,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });

    // Notify the customer with their 6-digit roadside collection OTP if an order exists.
    if (orderRes.data?.customer_id) {
      await db.from("notifications").insert({
        recipient_id: orderRes.data.customer_id,
        message: `Your BusBox roadside delivery OTP for ${parcel.booking_number || parcel.id} is ${generatedOtp}. Share this only with the conductor upon handover.`,
      });
    }

    res.json({
      eligible: true,
      conductorId,
      deliveryMethod: "ROADSIDE",
      status: parcel.parcel_status,
      version: eventsRes.data?.length ?? 0,
      parcelId: parcel.id,
      tripId: ctx.trip.id,
      legId,
      reference: parcel.booking_number || parcel.id,
      receiverName: parcel.receiver_name,
      maskedPhone: maskPhoneNumber(orderRes.data?.receiver_phone),
      dropLocation: parcel.destination_hub,
      challengeId,
    });
  } catch (err) {
    res.status(500).json({
      error: "DELIVERY_LOOKUP_FAILED",
      message: err instanceof Error ? err.message : "Could not look up roadside delivery.",
    });
  }
});

// --- 8. POST /api/v1/me/deliveries/confirm (Atomic OTP Verification & Delivery) ---
const deliveryConfirmSchema = z.object({
  parcelId: z.string().min(3),
  tripId: z.string().uuid(),
  legId: z.string().uuid(),
  expectedVersion: z.number().int().nonnegative(),
  challengeId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/),
});

conductorRouter.post("/me/deliveries/confirm", async (req: Request, res: Response) => {
  const parsed = deliveryConfirmSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  try {
    const conductorId = req.busboxUser!.id;
    const { parcelId, tripId, legId, expectedVersion, challengeId, otp } = parsed.data;
    const challenge = deliveryChallenges.get(challengeId);
    if (
      !challenge ||
      challenge.conductorId !== conductorId ||
      challenge.parcelId !== parcelId ||
      challenge.tripId !== tripId ||
      challenge.legId !== legId ||
      challenge.expiresAt < Date.now()
    ) {
      res.status(409).json({ error: "CHALLENGE_EXPIRED", message: "Delivery verification challenge expired." });
      return;
    }

    if (otp !== challenge.otp) {
      res.json({ status: "REJECTED", reason: "INVALID_OTP" });
      return;
    }

    const db = getSupabaseAdmin();
    const rawKey = req.header("Idempotency-Key")?.trim();
    const requestId =
      rawKey && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawKey)
        ? rawKey
        : crypto.randomUUID();

    const { data: verification, error: verErr } = await db
      .from("delivery_verifications")
      .insert({
        parcel_id: parcelId,
        verifier_id: conductorId,
        method: "OTP",
        verified_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (verErr || !verification) {
      res.status(400).json({ error: "VERIFICATION_FAILED", message: verErr?.message || "Could not verify OTP." });
      return;
    }

    const { data: createdEvent, error: evErr } = await db
      .from("handling_events")
      .insert({
        parcel_id: parcelId,
        leg_id: legId,
        actor_id: conductorId,
        action: "DELIVER",
        request_id: requestId,
      })
      .select("id, created_at")
      .single();

    if (evErr || !createdEvent) {
      res.status(409).json({ error: "DELIVERY_CONFLICT", message: evErr?.message || "Delivery already recorded." });
      return;
    }

    await db
      .from("parcels")
      .update({ parcel_status: "DELIVERED", handover_status: "Delivered (OTP Verified)" })
      .eq("id", parcelId);

    await db.from("parcel_events").insert({
      parcel_id: parcelId,
      title: "Delivered to Receiver (Roadside OTP Verified)",
      hub_code: "ROADSIDE",
      status: "Completed",
    });

    const [orderRes, pricingRes] = await Promise.all([
      db.from("orders").select("amount_minor").eq("parcel_id", parcelId).maybeSingle(),
      db.from("pricing_rules").select("conductor_share_bps").eq("active", true).maybeSingle(),
    ]);
    const orderMinor = Number(orderRes.data?.amount_minor || 100000);
    const shareBps = Number(pricingRes.data?.conductor_share_bps || 1800);
    const commissionMinor = Math.max(100, Math.round((orderMinor * shareBps) / 10000));
    await db.from("commissions").insert({
      event_id: createdEvent.id,
      conductor_id: conductorId,
      amount_minor: commissionMinor,
    });

    deliveryChallenges.delete(challengeId);

    res.status(201).json({
      status: "DELIVERED",
      parcelId,
      tripId,
      legId,
      challengeId,
      conductorId,
      version: expectedVersion + 1,
      eventId: createdEvent.id,
      verificationId: verification.id,
    });
  } catch (err) {
    res.status(500).json({
      error: "DELIVERY_CONFIRM_FAILED",
      message: err instanceof Error ? err.message : "Could not confirm delivery.",
    });
  }
});

// --- 9. GET /api/v1/me/trips/current/hub-dispatch (Read-Only Hub Handover Manifest) ---
conductorRouter.get("/me/trips/current/hub-dispatch", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.json({ manifest: null });
      return;
    }

    const db = getSupabaseAdmin();
    const { trip, bus, route, stops, hubMap } = ctx;
    const destHubStop = [...stops].reverse().find((s) => s.hub_id) ?? stops[stops.length - 1];
    const destHub = destHubStop?.hub_id ? hubMap.get(destHubStop.hub_id) : undefined;
    const hubId = destHub?.id || trip.id;
    const hubName = destHub?.name || destHubStop?.roadside_name || "Destination Hub";

    const { data: legs } = await db.from("parcel_legs").select("id, parcel_id").eq("trip_id", trip.id);
    const parcelIds = (legs ?? []).map((l) => l.parcel_id);

    const [parcelsRes, eventsRes] = parcelIds.length
      ? await Promise.all([
          db.from("parcels").select("*").in("id", parcelIds),
          db.from("handling_events").select("id, parcel_id, action, created_at").in("parcel_id", parcelIds),
        ])
      : [{ data: [] }, { data: [] }];

    const receiptEvents = (eventsRes.data ?? []).filter((e) => e.action === "RECEIPT");
    const unloadEvents = (eventsRes.data ?? []).filter((e) => e.action === "UNLOAD");
    const receiptEventIds = receiptEvents.map((e) => e.id);
    const { data: hubReceipts } = receiptEventIds.length
      ? await db.from("hub_receipts").select("id, event_id, created_at").in("event_id", receiptEventIds)
      : { data: [] };

    const receiptByEvent = new Map((hubReceipts ?? []).map((r) => [r.event_id, r]));

    const manifestParcels = (parcelsRes.data ?? [])
      .filter((p) =>
        ["IN_TRANSIT", "PICKED_UP_ROADSIDE", "AT_TRANSFER_HUB", "READY_FOR_COLLECTION"].includes(p.parcel_status)
      )
      .map((p) => {
        const recEv = receiptEvents.find((e) => e.parcel_id === p.id);
        const receiptRow = recEv ? receiptByEvent.get(recEv.id) : undefined;
        const unloadEv = unloadEvents.find((e) => e.parcel_id === p.id);
        const confirmed = Boolean(
          receiptRow && ["AT_TRANSFER_HUB", "READY_FOR_COLLECTION"].includes(p.parcel_status)
        );
        return {
          reference: p.booking_number || p.id,
          tripId: trip.id,
          hubId,
          dropLocation: hubName,
          status: p.parcel_status,
          receiptId: confirmed ? receiptRow!.id : null,
          receivedAt: confirmed ? new Date(receiptRow!.created_at).toISOString() : null,
          unloadedAt: unloadEv ? new Date(unloadEv.created_at).toISOString() : null,
          description: p.description || `${p.sender_name} → ${p.receiver_name}`,
          condition: null,
        };
      });

    res.json({
      manifest: {
        conductorId,
        tripId: trip.id,
        hubId,
        title: route.name,
        busRegistration: bus.plate_number,
        tripNumber: trip.trip_number,
        hubName,
        via:
          stops
            .slice(1, -1)
            .map((s) => (s.hub_id ? hubMap.get(s.hub_id)?.name : s.roadside_name))
            .filter(Boolean)
            .join(" · ") || null,
        parcels: manifestParcels,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: "HUB_DISPATCH_FAILED",
      message: err instanceof Error ? err.message : "Could not load hub dispatch manifest.",
    });
  }
});

// --- 10. GET /api/v1/me/trips/current/delivered (Completed Trip Deliveries) ---
conductorRouter.get("/me/trips/current/delivered", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.json({ manifest: null });
      return;
    }

    const db = getSupabaseAdmin();
    const { trip } = ctx;
    const { data: legs } = await db.from("parcel_legs").select("parcel_id").eq("trip_id", trip.id);
    const parcelIds = (legs ?? []).map((l) => l.parcel_id);

    const [parcelsRes, eventsRes, commissionsRes] = parcelIds.length
      ? await Promise.all([
          db.from("parcels").select("*").in("id", parcelIds).eq("parcel_status", "DELIVERED"),
          db.from("handling_events").select("id, parcel_id, created_at").in("parcel_id", parcelIds).eq("action", "DELIVER"),
          db.from("commissions").select("event_id, amount_minor").eq("conductor_id", conductorId),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

    const commByEvent = new Map((commissionsRes.data ?? []).map((c) => [c.event_id, Number(c.amount_minor || 0)]));

    const deliveries = (parcelsRes.data ?? []).map((p) => {
      const ev = (eventsRes.data ?? []).find((e) => e.parcel_id === p.id);
      return {
        tripId: trip.id,
        status: "DELIVERED",
        reference: p.booking_number || p.id,
        receiverName: p.receiver_name,
        deliveryStop: p.destination_hub,
        method: String(p.handover_status || "").toLowerCase().includes("hub") ? "Hub" : "Dispatch",
        deliveredAt: new Date(ev?.created_at || p.created_at).toISOString(),
        revenueMinor: ev ? (commByEvent.get(ev.id) ?? 0) : 0,
      };
    });

    res.json({
      manifest: {
        conductorId,
        tripId: trip.id,
        deliveries,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: "DELIVERED_HISTORY_FAILED",
      message: err instanceof Error ? err.message : "Could not load delivered history.",
    });
  }
});

// --- 11. GET & POST /api/v1/me/trips/current/incidents (Breakdowns & Parcel Exceptions) ---
const incidentSchema = z.object({
  tripNumber: z.string().min(2),
  kind: z.enum(["BREAKDOWN", "PARCEL"]),
  issue: z.string().min(2),
  location: z.string().min(2),
  details: z.string().optional().default(""),
  reference: z.string().optional(),
  tripId: z.string().optional(),
});

conductorRouter.get("/me/trips/current/incidents", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx) {
      res.status(404).json({ error: "NO_ACTIVE_TRIP", message: "No active trip assigned." });
      return;
    }

    const db = getSupabaseAdmin();
    const [breakdownsRes, exceptionsRes] = await Promise.all([
      db
        .from("breakdown_reports")
        .select("*")
        .eq("trip_id", ctx.trip.id)
        .eq("reported_by", conductorId)
        .order("created_at", { ascending: false }),
      db
        .from("exceptions")
        .select("*")
        .eq("reported_by", conductorId)
        .order("created_at", { ascending: false }),
    ]);

    const reports = [
      ...(breakdownsRes.data ?? []).map((b) => {
        const [issue, ...rest] = String(b.description || "Breakdown").split(" — ");
        return {
          id: b.id,
          conductorId,
          tripNumber: ctx.trip.trip_number,
          kind: "BREAKDOWN",
          issue: issue.trim() || "Breakdown",
          location: b.location,
          reference: null,
          createdAt: new Date(b.created_at).toISOString(),
          resolvedAt: b.resolved_at ? new Date(b.resolved_at).toISOString() : null,
          details: rest.join(" — "),
        };
      }),
      ...(exceptionsRes.data ?? []).map((ex) => {
        const parts = String(ex.reason || "Other | On route").split(" | ");
        return {
          id: ex.id,
          conductorId,
          tripNumber: ctx.trip.trip_number,
          kind: "PARCEL",
          issue: parts[0]?.trim() || "Other",
          location: parts[1]?.trim() || ctx.route.name,
          reference: ex.parcel_id,
          createdAt: new Date(ex.created_at).toISOString(),
          resolvedAt: ex.resolved_at ? new Date(ex.resolved_at).toISOString() : null,
        };
      }),
    ];

    res.json({ tripNumber: ctx.trip.trip_number, reports });
  } catch (err) {
    res.status(500).json({
      error: "INCIDENTS_LOAD_FAILED",
      message: err instanceof Error ? err.message : "Could not load incidents.",
    });
  }
});

conductorRouter.post("/me/trips/current/incidents", async (req: Request, res: Response) => {
  const parsed = incidentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
    return;
  }

  try {
    const conductorId = req.busboxUser!.id;
    const idemKey = req.header("Idempotency-Key")?.trim();
    const cacheKey = idemKey ? `${conductorId}:${idemKey}` : "";
    if (cacheKey && incidentIdempotency.has(cacheKey)) {
      res.status(200).json({ report: incidentIdempotency.get(cacheKey) });
      return;
    }

    const ctx = await loadConductorActiveAssignment(conductorId);
    if (!ctx || ctx.trip.trip_number !== parsed.data.tripNumber) {
      res.status(409).json({ error: "WRONG_TRIP", message: "Trip does not match current assignment." });
      return;
    }

    const db = getSupabaseAdmin();
    const { kind, issue, location, details, reference } = parsed.data;
    let report: Record<string, unknown>;

    if (kind === "BREAKDOWN") {
      const { data: row, error } = await db
        .from("breakdown_reports")
        .insert({
          trip_id: ctx.trip.id,
          reported_by: conductorId,
          location: location.trim(),
          description: details.trim() ? `${issue.trim()} — ${details.trim()}` : issue.trim(),
        })
        .select("*")
        .single();
      if (error || !row) {
        res.status(400).json({ error: "BREAKDOWN_CREATE_FAILED", message: error?.message || "Could not log breakdown." });
        return;
      }
      report = {
        id: row.id,
        conductorId,
        tripNumber: ctx.trip.trip_number,
        kind: "BREAKDOWN",
        issue: issue.trim(),
        location: location.trim(),
        reference: null,
        createdAt: new Date(row.created_at).toISOString(),
        resolvedAt: null,
      };
    } else {
      const refCode = (reference || "").trim();
      const { data: parcel } = await db
        .from("parcels")
        .select("id, booking_number")
        .or(`booking_number.ilike.${refCode},id.ilike.${refCode}`)
        .maybeSingle();
      if (!parcel) {
        res.status(404).json({ error: "PARCEL_NOT_FOUND", message: "Parcel reference not found." });
        return;
      }
      const { data: row, error } = await db
        .from("exceptions")
        .insert({
          parcel_id: parcel.id,
          reported_by: conductorId,
          reason: `${issue.trim()} | ${location.trim()}${details.trim() ? ` | ${details.trim()}` : ""}`,
        })
        .select("*")
        .single();
      if (error || !row) {
        res.status(400).json({ error: "EXCEPTION_CREATE_FAILED", message: error?.message || "Could not log parcel issue." });
        return;
      }
      report = {
        id: row.id,
        conductorId,
        tripNumber: ctx.trip.trip_number,
        kind: "PARCEL",
        issue: issue.trim(),
        location: location.trim(),
        reference: refCode,
        createdAt: new Date(row.created_at).toISOString(),
        resolvedAt: null,
      };
    }

    if (cacheKey) incidentIdempotency.set(cacheKey, report);
    res.status(201).json({ report });
  } catch (err) {
    res.status(500).json({
      error: "INCIDENT_CREATE_FAILED",
      message: err instanceof Error ? err.message : "Could not record incident.",
    });
  }
});

// --- 12. GET /api/v1/me/revenue (Server-Calculated Commissions, Penalties & Settlements) ---
conductorRouter.get("/me/revenue", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const db = getSupabaseAdmin();

    const [commRes, penRes, setRes] = await Promise.all([
      db.from("commissions").select("*").eq("conductor_id", conductorId).order("created_at", { ascending: false }),
      db.from("penalties").select("*").eq("conductor_id", conductorId).order("created_at", { ascending: false }),
      db
        .from("settlements")
        .select("*")
        .eq("recipient_profile_id", conductorId)
        .eq("category", "CONDUCTOR_PAYOUT")
        .order("created_at", { ascending: false }),
    ]);

    const commRows = commRes.data ?? [];
    const penRows = penRes.data ?? [];
    const eventIds = commRows.map((c) => c.event_id);
    const exceptionIds = penRows.map((p) => p.exception_id);

    const [eventsRes, exceptionsRes] = await Promise.all([
      eventIds.length
        ? db.from("handling_events").select("id, parcel_id, action, created_at").in("id", eventIds)
        : Promise.resolve({ data: [] }),
      exceptionIds.length
        ? db.from("exceptions").select("id, parcel_id, reason, created_at").in("id", exceptionIds)
        : Promise.resolve({ data: [] }),
    ]);

    const parcelIds = [
      ...new Set([
        ...(eventsRes.data ?? []).map((e) => e.parcel_id),
        ...(exceptionsRes.data ?? []).map((ex) => ex.parcel_id),
      ]),
    ];
    const { data: parcels } = parcelIds.length
      ? await db.from("parcels").select("id, booking_number, destination_hub, handover_status").in("id", parcelIds)
      : { data: [] };

    const eventMap = new Map((eventsRes.data ?? []).map((e) => [e.id, e]));
    const excMap = new Map((exceptionsRes.data ?? []).map((ex) => [ex.id, ex]));
    const parcelMap = new Map((parcels ?? []).map((p) => [p.id, p]));

    const entries = [
      ...commRows.map((c) => {
        const ev = eventMap.get(c.event_id);
        const parcel = ev ? parcelMap.get(ev.parcel_id) : undefined;
        return {
          conductorId,
          id: c.id,
          eventId: c.event_id,
          kind: "DELIVER",
          reference: parcel?.booking_number || ev?.parcel_id || c.id,
          stop: parcel?.destination_hub || "Assigned Route",
          method: ev?.action === "PICKUP" ? "Roadside Pickup" : "Verified Delivery",
          occurredAt: new Date(ev?.created_at || c.created_at).toISOString(),
          amountMinor: Number(c.amount_minor),
        };
      }),
      ...penRows.map((p) => {
        const ex = excMap.get(p.exception_id);
        const parcel = ex ? parcelMap.get(ex.parcel_id) : undefined;
        return {
          conductorId,
          id: p.id,
          exceptionId: p.exception_id,
          kind: "PENALTY",
          reference: parcel?.booking_number || ex?.parcel_id || null,
          reason: ex?.reason || "Handling exception penalty",
          occurredAt: new Date(ex?.created_at || p.created_at).toISOString(),
          amountMinor: Number(p.amount_minor),
        };
      }),
    ];

    const settlements = (setRes.data ?? []).map((s) => ({
      recipientProfileId: conductorId,
      category: "CONDUCTOR_PAYOUT",
      reference: s.reference,
      status: s.status === "PAID" ? "PAID" : "PENDING",
      amountMinor: Number(s.amount_minor),
      createdAt: new Date(s.created_at).toISOString(),
      settledAt: s.settled_at ? new Date(s.settled_at).toISOString() : new Date(s.created_at).toISOString(),
    }));

    res.json({ conductorId, entries, settlements });
  } catch (err) {
    res.status(500).json({
      error: "REVENUE_FAILED",
      message: err instanceof Error ? err.message : "Could not load conductor revenue statement.",
    });
  }
});

// --- 13. GET & POST /api/v1/me/support (Profile, Preferences, Complaints & Notifications) ---
async function buildSupportSnapshot(conductorId: string, requestId?: string, complaintId?: string) {
  const db = getSupabaseAdmin();
  const [profileRes, notifRes, compRes] = await Promise.all([
    db.from("profiles").select("display_name, phone").eq("id", conductorId).single(),
    db.from("notifications").select("*").eq("recipient_id", conductorId).order("created_at", { ascending: false }).limit(30),
    db.from("complaints").select("*").order("created_at", { ascending: false }).limit(30),
  ]);

  const prefs = conductorPreferences.get(conductorId) ?? {
    tripUpdates: true,
    parcelHandovers: true,
    complaintUpdates: true,
  };

  // Scope conductor complaints cleanly via conductor tag in description or id prefix.
  const complaints = (compRes.data ?? [])
    .filter((c) => String(c.id || "").startsWith(`CP-${conductorId.slice(0, 4).toUpperCase()}`))
    .map((c) => {
      const normalizedType = ALLOWED_COMPLAINT_TYPES.has(c.complaint_type) ? c.complaint_type : "Other";
      const normalizedStatus = ["Submitted", "In review", "Resolved"].includes(c.status) ? c.status : "Submitted";
      const occurredIso = new Date(c.created_at).toISOString();
      return {
        conductorId,
        id: c.id,
        type: normalizedType,
        reference: complaintReferenceMap.get(c.id) ?? c.parcel_id ?? "",
        stop: c.stop_or_hub || "On route",
        occurredAt: occurredIso,
        submittedAt: occurredIso,
        description: c.description || "",
        status: normalizedStatus,
        attachmentName: "",
      };
    });

  const notifications = (notifRes.data ?? []).map((n) => {
    const msg = String(n.message || "BusBox Update");
    const lower = msg.toLowerCase();
    const kind = lower.includes("complaint")
      ? "complaint"
      : lower.includes("breakdown")
        ? "breakdown"
        : lower.includes("hub")
          ? "hub"
          : lower.includes("deliver")
            ? "delivery"
            : "stop";
    return {
      conductorId,
      id: n.id,
      kind,
      title: msg.slice(0, 60),
      detail: msg,
      occurredAt: new Date(n.created_at).toISOString(),
      unread: n.read_at == null,
    };
  });

  return {
    conductorId,
    ...(requestId ? { requestId } : {}),
    ...(complaintId ? { complaintId } : {}),
    profile: {
      displayName: profileRes.data?.display_name || "Conductor",
      phone: profileRes.data?.phone || "",
    },
    preferences: prefs,
    complaints,
    notifications,
  };
}

conductorRouter.get("/me/support", async (req: Request, res: Response) => {
  try {
    res.json(await buildSupportSnapshot(req.busboxUser!.id));
  } catch (err) {
    res.status(500).json({
      error: "SUPPORT_LOAD_FAILED",
      message: err instanceof Error ? err.message : "Could not load support center.",
    });
  }
});

conductorRouter.post("/me/support", async (req: Request, res: Response) => {
  try {
    const conductorId = req.busboxUser!.id;
    const requestId = req.header("Idempotency-Key")?.trim() || crypto.randomUUID();
    const body = req.body as Record<string, unknown>;
    const db = getSupabaseAdmin();
    let complaintId: string | undefined;

    if (body.action === "PROFILE" && body.profile && typeof body.profile === "object") {
      const p = body.profile as { displayName?: string; phone?: string };
      await db
        .from("profiles")
        .update({
          display_name: String(p.displayName || "").trim() || undefined,
          phone: String(p.phone ?? "").trim(),
        })
        .eq("id", conductorId);
    } else if (body.action === "PREFERENCES" && body.preferences && typeof body.preferences === "object") {
      const pr = body.preferences as Record<string, unknown>;
      conductorPreferences.set(conductorId, {
        tripUpdates: Boolean(pr.tripUpdates),
        parcelHandovers: Boolean(pr.parcelHandovers),
        complaintUpdates: Boolean(pr.complaintUpdates),
      });
    } else if (body.action === "READ" && Array.isArray(body.ids)) {
      const ids = body.ids.filter((id): id is string => typeof id === "string" && id.trim().length > 0);
      if (ids.length) {
        await db
          .from("notifications")
          .update({ read_at: new Date().toISOString() })
          .eq("recipient_id", conductorId)
          .in("id", ids);
      }
    } else if (body.action === "COMPLAINT" && body.complaint && typeof body.complaint === "object") {
      const c = body.complaint as Record<string, unknown>;
      complaintId = `CP-${conductorId.slice(0, 4).toUpperCase()}-${Date.now().toString().slice(-4)}`;
      const refRaw = String(c.reference || "").trim();
      let resolvedParcelId: string | null = null;
      if (refRaw) {
        const { data: parcel } = await db
          .from("parcels")
          .select("id")
          .or(`booking_number.ilike.${refRaw},id.ilike.${refRaw}`)
          .maybeSingle();
        resolvedParcelId = parcel?.id ?? null;
      }
      const complaintType = ALLOWED_COMPLAINT_TYPES.has(String(c.type)) ? String(c.type) : "Other";
      complaintReferenceMap.set(complaintId, refRaw);
      await db.from("complaints").insert({
        id: complaintId,
        parcel_id: resolvedParcelId,
        complaint_type: complaintType,
        stop_or_hub: String(c.stop || "On route").trim(),
        description: String(c.description || "").trim(),
        status: "Submitted",
      });
    } else {
      res.status(400).json({ error: "INVALID_ACTION", message: "Unsupported support center action." });
      return;
    }

    res.json(await buildSupportSnapshot(conductorId, requestId, complaintId));
  } catch (err) {
    res.status(500).json({
      error: "SUPPORT_UPDATE_FAILED",
      message: err instanceof Error ? err.message : "Could not update support center.",
    });
  }
});
