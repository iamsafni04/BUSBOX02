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
