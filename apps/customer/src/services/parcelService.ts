// Supabase parcel booking, shipment list, history, and live tracking service.
import type { ParcelStatus } from "@busbox/database";
import { supabase } from "../lib/supabase";
import { addNotification } from "./portalService";

// Parcel status labels displayed in Customer Portal badges and filters.
export type CustomerParcelStatusLabel =
  | "Booked"
  | "QR Labeled"
  | "In Transit"
  | "At Hub"
  | "Delivered";

// Full parcel record returned by the Customer Portal services.
export type CustomerParcel = {
  bookingId: string;
  customerId: string;
  senderName: string;
  senderPhone: string;
  originCity: string;
  receiverName: string;
  receiverPhone: string;
  destinationCity: string;
  route: string;
  serviceType: "hub-roadside" | "door-to-door";
  originMethod: "roadside" | "nearest-hub";
  destinationMethod: "roadside" | "nearest-hub";
  collectionType: "Roadside" | "Nearest Hub";
  weightKg: number;
  dimensionsCm: string;
  category: string;
  currentBusOrHub: string;
  busPlate: string;
  conductorName: string;
  currentLocation: string;
  latitude?: number | null;
  longitude?: number | null;
  headingDeg: number;
  otpCode: string;
  feeLkr: number;
  status: ParcelStatus;
  statusLabel: CustomerParcelStatusLabel;
  actionLabel: "Track Live" | "Receipt" | "View Hub";
  createdAt: string;
};

// Input required when a customer confirms a new booking.
export type CreateBookingInput = {
  senderName: string;
  senderPhone: string;
  originCity: string;
  receiverName: string;
  receiverPhone: string;
  destinationCity: string;
  serviceType: "hub-roadside" | "door-to-door";
  originMethod: "roadside" | "nearest-hub";
  destinationMethod: "roadside" | "nearest-hub";
  originHubId?: string;
  destinationHubId?: string;
  originStopLabel?: string;
  destinationStopLabel?: string;
  weightKg: number;
  dimensionsCm: string;
  category: string;
  photoFile?: File | null;
};

// Live hub fetched from public.hubs (managed by Admin & Hub Management).
export type AvailableHub = {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  status: string;
};

// Live roadside bus stop fetched from public.route_stops (managed by Admin & Bus Management).
export type AvailableRoadsideStop = {
  id: string;
  name: string;
  routeName: string;
};

type HubRow = {
  id: string;
  code: string;
  name: string;
  city?: string | null;
  province?: string | null;
  status?: string | null;
};

type ParcelRow = {
  id: string;
  booking_number: string | null;
  sender_name: string;
  receiver_name: string;
  origin_hub: string;
  destination_hub: string;
  bus_number: string | null;
  handover_status: string;
  parcel_status: string;
  created_at: string | null;
};

type OrderRow = {
  id: string;
  parcel_id: string | null;
  customer_id: string;
  sender_name: string;
  receiver_name: string;
  receiver_phone: string;
  amount_minor: number;
  status: string;
  created_at: string;
};

type ParcelDetailsRow = {
  parcel_id: string;
  weight_kg: number | null;
  dimensions_cm: string | null;
  category: string | null;
  photo_path: string | null;
  origin_method: "roadside" | "nearest-hub" | null;
  destination_method: "roadside" | "nearest-hub" | null;
};

// Generate a unique BusBox Booking ID (BBX-YYYY-NNNN).
function generateBookingId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `BBX-${year}-${suffix}`;
}

// Derive a consistent 6-digit handover OTP from the Booking ID so it stays identical across screens.
function getHandoverOtp(bookingId: string): string {
  let hash = 0;
  for (let i = 0; i < bookingId.length; i += 1) {
    hash = (hash * 31 + bookingId.charCodeAt(i)) % 900000;
  }
  return `#${100000 + Math.abs(hash)}`;
}

// Map database parcel_status strings to the shared ParcelStatus and UI badge label.
function mapStatus(rawStatus: string): {
  status: ParcelStatus;
  statusLabel: CustomerParcelStatusLabel;
  actionLabel: "Track Live" | "Receipt" | "View Hub";
} {
  const upper = rawStatus.toUpperCase();
  if (upper.includes("DELIVER")) {
    return { status: "DELIVERED", statusLabel: "Delivered", actionLabel: "Receipt" };
  }
  if (upper.includes("TRANSIT") || upper.includes("ON_ROUTE") || upper.includes("PICKED")) {
    return { status: "IN_TRANSIT", statusLabel: "In Transit", actionLabel: "Track Live" };
  }
  if (upper.includes("QR") || upper.includes("ORIGIN_HUB")) {
    return { status: "AT_ORIGIN_HUB", statusLabel: "QR Labeled", actionLabel: "Track Live" };
  }
  if (upper.includes("TRANSFER") || upper.includes("READY") || upper.includes("HUB")) {
    return { status: "READY_FOR_COLLECTION", statusLabel: "At Hub", actionLabel: "View Hub" };
  }
  return { status: "BOOKED", statusLabel: "Booked", actionLabel: "Track Live" };
}

// Convert a Supabase parcel row + optional order & parcel specs rows into the CustomerParcel shape used by UI pages.
function toCustomerParcel(
  parcel: ParcelRow,
  order?: OrderRow | null,
  liveHeadingDeg = 0,
  liveBusPlate?: string | null,
  liveCoords?: { lat: number; lng: number } | null,
  details?: ParcelDetailsRow | null
): CustomerParcel {
  const bookingId = parcel.booking_number || parcel.id;
  const mapped = mapStatus(parcel.parcel_status);
  // Read saved pickup/collection choices from customer_parcel_details (with fallback for older bookings).
  const legacyIsHub = parcel.handover_status.toLowerCase().includes("hub");
  const originMethod: "roadside" | "nearest-hub" =
    details?.origin_method === "nearest-hub" || details?.origin_method === "roadside"
      ? details.origin_method
      : legacyIsHub
        ? "nearest-hub"
        : "roadside";
  const destinationMethod: "roadside" | "nearest-hub" =
    details?.destination_method === "nearest-hub" || details?.destination_method === "roadside"
      ? details.destination_method
      : legacyIsHub
        ? "nearest-hub"
        : "roadside";
  const collectionType: "Roadside" | "Nearest Hub" =
    destinationMethod === "nearest-hub" ? "Nearest Hub" : "Roadside";
  const busPlate = liveBusPlate || parcel.bus_number || "Pending bus assignment";
  const feeLkr = order ? Math.round(Number(order.amount_minor) / 100) : 0;

  return {
    bookingId,
    customerId: order?.customer_id ?? "",
    senderName: parcel.sender_name,
    senderPhone: "",
    originCity: parcel.origin_hub,
    receiverName: parcel.receiver_name,
    receiverPhone: order?.receiver_phone ?? "",
    destinationCity: parcel.destination_hub,
    route: `${parcel.origin_hub} → ${parcel.destination_hub}`,
    serviceType: "hub-roadside",
    originMethod,
    destinationMethod,
    collectionType,
    weightKg: details?.weight_kg != null ? Number(details.weight_kg) : 1,
    dimensionsCm: details?.dimensions_cm || "Standard",
    category: details?.category || "Parcel",
    currentBusOrHub:
      parcel.bus_number
        ? `Bus ${parcel.bus_number}`
        : `${parcel.origin_hub} (${mapped.statusLabel})`,
    busPlate,
    conductorName: parcel.bus_number ? "Assigned BusBox Conductor" : "Assigned at pickup",
    currentLocation: parcel.origin_hub,
    latitude: liveCoords?.lat ?? null,
    longitude: liveCoords?.lng ?? null,
    headingDeg: liveHeadingDeg,
    otpCode: getHandoverOtp(bookingId),
    feeLkr,
    status: mapped.status,
    statusLabel: mapped.statusLabel,
    actionLabel: mapped.actionLabel,
    createdAt: parcel.created_at ?? order?.created_at ?? new Date().toISOString(),
  };
}

// Active tariff rules loaded from Admin's public.pricing_rules table (in LKR).
export type PricingRules = {
  baseFareLkr: number;
  ratePerKgLkr: number;
  transferHubFeeLkr: number;
  roadsidePickupFeeLkr: number;
};

// Default fallback tariffs matching Admin's seeded DEFAULT pricing_rules row.
export const DEFAULT_PRICING_RULES: PricingRules = {
  baseFareLkr: 450,
  ratePerKgLkr: 140,
  transferHubFeeLkr: 180,
  roadsidePickupFeeLkr: 120,
};

// Fetch the active tariff configuration from Admin's public.pricing_rules table.
export async function getActivePricingRules(): Promise<PricingRules> {
  const { data, error } = await supabase
    .from("pricing_rules")
    .select(
      "base_fare_minor, rate_per_kg_minor, transfer_hub_fee_minor, roadside_pickup_fee_minor"
    )
    .eq("active", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_PRICING_RULES;
  }

  return {
    baseFareLkr: Math.round(Number(data.base_fare_minor) / 100),
    ratePerKgLkr: Math.round(Number(data.rate_per_kg_minor) / 100),
    transferHubFeeLkr: Math.round(Number(data.transfer_hub_fee_minor) / 100),
    roadsidePickupFeeLkr: Math.round(Number(data.roadside_pickup_fee_minor) / 100),
  };
}

// Calculate parcel delivery fee in LKR using Admin's live pricing rules, weight, and service/handoff mode.
export function calculateBookingFee(
  weightKg: number,
  serviceType: "hub-roadside" | "door-to-door",
  rules: PricingRules = DEFAULT_PRICING_RULES,
  hasRoadside = false
): { baseFee: number; serviceFee: number; totalLkr: number } {
  const safeWeight = Number.isFinite(weightKg) && weightKg > 0 ? weightKg : 1;
  const baseFee = Math.round(rules.baseFareLkr + safeWeight * rules.ratePerKgLkr);
  const serviceFee =
    serviceType === "door-to-door"
      ? rules.transferHubFeeLkr + rules.roadsidePickupFeeLkr * 2
      : rules.transferHubFeeLkr + (hasRoadside ? rules.roadsidePickupFeeLkr : 0);
  return {
    baseFee,
    serviceFee,
    totalLkr: baseFee + serviceFee,
  };
}

// Fetch active BusBox hubs from public.hubs (added by Admin & Hub Management).
export async function getAvailableHubs(): Promise<AvailableHub[]> {
  const { data, error } = await supabase
    .from("hubs")
    .select("*")
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return ((data as HubRow[] | null) ?? [])
    .filter((h) => (h.status ?? "Active") !== "Maintenance")
    .map((h) => ({
      id: h.id,
      code: h.code,
      name: h.name,
      city: h.city?.trim() || h.name.split(" ")[0] || "",
      province: h.province?.trim() || "",
      status: h.status?.trim() || "Active",
    }));
}

// Fetch roadside bus stops from public.route_stops (added by Admin & Bus Management).
export async function getAvailableRoadsideStops(): Promise<AvailableRoadsideStop[]> {
  const { data, error } = await supabase
    .from("route_stops")
    .select("id, roadside_name, routes(name)")
    .not("roadside_name", "is", null)
    .order("roadside_name", { ascending: true });

  if (error) {
    // Return empty list gracefully if route_stops read policy has not been enabled yet.
    return [];
  }

  const seen = new Set<string>();
  const stops: AvailableRoadsideStop[] = [];

  for (const row of data ?? []) {
    const rawName = (row.roadside_name as string | null)?.trim();
    if (!rawName) continue;

    const routeObj = Array.isArray(row.routes) ? row.routes[0] : row.routes;
    const routeName = (routeObj as { name?: string } | null)?.name ?? "BusBox Corridor";
    const key = `${rawName.toLowerCase()}::${routeName.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    stops.push({
      id: row.id as string,
      name: rawName,
      routeName,
    });
  }

  return stops;
}

// Sort hubs so those in the customer's district/city or province appear first as "Nearby".
export function sortHubsByNearby(
  hubs: AvailableHub[],
  district: string,
  province: string
): Array<AvailableHub & { isNearby: boolean }> {
  const cleanDistrict = district.trim().toLowerCase();
  const cleanProvince = province.trim().toLowerCase();

  function score(hub: AvailableHub): number {
    const nameLower = hub.name.toLowerCase();
    const cityLower = hub.city.toLowerCase();
    const provLower = hub.province.toLowerCase();

    if (cleanDistrict && (cityLower.includes(cleanDistrict) || nameLower.includes(cleanDistrict))) {
      return 2;
    }
    if (cleanProvince && provLower.includes(cleanProvince)) {
      return 1;
    }
    return 0;
  }

  return [...hubs]
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name))
    .map((hub) => ({
      ...hub,
      isNearby: score(hub) > 0,
    }));
}

// Match chosen hub IDs (or typed cities) to two distinct real hub records in public.hubs.
async function pickOriginAndDestinationHubs(
  originText: string,
  destinationText: string,
  preferredOriginHubId?: string,
  preferredDestinationHubId?: string
): Promise<{ originHub: AvailableHub; destinationHub: AvailableHub }> {
  const hubs = await getAvailableHubs();
  if (hubs.length < 2) {
    throw new Error("At least 2 hubs must exist in public.hubs to create an order.");
  }

  const originQuery = originText.trim().toLowerCase();
  const destQuery = destinationText.trim().toLowerCase();

  const originHub =
    (preferredOriginHubId ? hubs.find((h) => h.id === preferredOriginHubId) : undefined) ??
    hubs.find(
      (h) =>
        originQuery.length > 0 &&
        (h.name.toLowerCase().includes(originQuery) ||
          h.city.toLowerCase().includes(originQuery) ||
          originQuery.includes(h.name.toLowerCase().split(" ")[0]))
    ) ??
    hubs[0];

  const otherHubs = hubs.filter((h) => h.id !== originHub.id);
  const destinationHub =
    (preferredDestinationHubId
      ? otherHubs.find((h) => h.id === preferredDestinationHubId)
      : undefined) ??
    otherHubs.find(
      (h) =>
        destQuery.length > 0 &&
        (h.name.toLowerCase().includes(destQuery) ||
          h.city.toLowerCase().includes(destQuery) ||
          destQuery.includes(h.name.toLowerCase().split(" ")[0]))
    ) ??
    otherHubs[0];

  return { originHub, destinationHub };
}

// Fetch all parcels belonging to the signed-in customer via public.orders + public.parcels.
export async function getMyParcels(customerId: string): Promise<CustomerParcel[]> {
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (ordersError) throw new Error(ordersError.message);
  if (!orders || orders.length === 0) return [];

  const parcelIds = orders
    .map((o) => o.parcel_id)
    .filter((id): id is string => Boolean(id));

  if (parcelIds.length === 0) return [];

  const [parcelsRes, detailsRes] = await Promise.all([
    supabase.from("parcels").select("*").in("id", parcelIds),
    supabase.from("customer_parcel_details").select("*").in("parcel_id", parcelIds),
  ]);

  if (parcelsRes.error) throw new Error(parcelsRes.error.message);

  const parcelMap = new Map<string, ParcelRow>();
  (parcelsRes.data ?? []).forEach((p) => parcelMap.set(p.id, p));

  const detailsMap = new Map<string, ParcelDetailsRow>();
  if (!detailsRes.error) {
    ((detailsRes.data as ParcelDetailsRow[] | null) ?? []).forEach((d) =>
      detailsMap.set(d.parcel_id, d)
    );
  }

  return orders
    .map((order) => {
      if (!order.parcel_id) return null;
      const parcel = parcelMap.get(order.parcel_id);
      const details = detailsMap.get(order.parcel_id) ?? null;
      return parcel ? toCustomerParcel(parcel, order, 0, null, null, details) : null;
    })
    .filter((item): item is CustomerParcel => item !== null);
}

// Fetch one parcel by Booking ID + its latest live GPS heading from public.trip_locations.
export async function getParcelByBookingId(
  bookingId: string
): Promise<CustomerParcel | null> {
  const cleanId = bookingId.trim();
  if (!cleanId) return null;

  const { data: parcel, error } = await supabase
    .from("parcels")
    .select("*")
    .or(`id.eq.${cleanId},booking_number.eq.${cleanId}`)
    .maybeSingle();

  if (error || !parcel) return null;

  // Load matching order row and saved parcel specs (weight, dimensions, category) in parallel.
  const [orderRes, detailsRes] = await Promise.all([
    supabase.from("orders").select("*").eq("parcel_id", parcel.id).maybeSingle(),
    supabase
      .from("customer_parcel_details")
      .select("*")
      .eq("parcel_id", parcel.id)
      .maybeSingle(),
  ]);
  const order = orderRes.data;
  const details = detailsRes.error ? null : (detailsRes.data as ParcelDetailsRow | null);

  // Check if a live bus trip & GPS position exist for this parcel.
  let liveHeadingDeg = 0;
  let liveBusPlate: string | null = null;
  let liveCoords: { lat: number; lng: number } | null = null;

  const { data: latestLeg } = await supabase
    .from("parcel_legs")
    .select("trip_id")
    .eq("parcel_id", parcel.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestLeg?.trip_id) {
    const { data: gps } = await supabase
      .from("trip_locations")
      .select("latitude, longitude, heading_deg")
      .eq("trip_id", latestLeg.trip_id)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (gps?.latitude != null && gps?.longitude != null) {
      liveCoords = { lat: Number(gps.latitude), lng: Number(gps.longitude) };
    }
    if (gps?.heading_deg !== null && gps?.heading_deg !== undefined) {
      liveHeadingDeg = Number(gps.heading_deg);
    }

    const { data: assignment } = await supabase
      .from("trip_assignments")
      .select("bus_id")
      .eq("trip_id", latestLeg.trip_id)
      .limit(1)
      .maybeSingle();

    if (assignment?.bus_id) {
      const { data: bus } = await supabase
        .from("buses")
        .select("plate_number")
        .eq("id", assignment.bus_id)
        .maybeSingle();
      liveBusPlate = bus?.plate_number ?? null;
    }
  }

  return toCustomerParcel(parcel, order, liveHeadingDeg, liveBusPlate, liveCoords, details);
}

// Create a real booking across parcels, orders, payment_attempts, parcel_events, and notifications.
export async function createParcelBooking(
  customerId: string,
  input: CreateBookingInput
): Promise<CustomerParcel> {
  const bookingId = generateBookingId();
  const livePricing = await getActivePricingRules();
  const hasRoadside =
    input.originMethod === "roadside" || input.destinationMethod === "roadside";
  const { totalLkr } = calculateBookingFee(
    input.weightKg,
    input.serviceType,
    livePricing,
    hasRoadside
  );
  const amountMinor = totalLkr * 100;

  const { originHub, destinationHub } = await pickOriginAndDestinationHubs(
    input.originCity,
    input.destinationCity,
    input.originHubId,
    input.destinationHubId
  );

  // 1. Insert the parcel record into public.parcels with a neutral intake handover_status.
  const { data: parcelRow, error: parcelError } = await supabase
    .from("parcels")
    .insert({
      id: bookingId,
      booking_number: bookingId,
      sender_name: input.senderName.trim(),
      receiver_name: input.receiverName.trim(),
      origin_hub: originHub.name,
      destination_hub: destinationHub.name,
      bus_number: null,
      handover_status: "Pending intake",
      parcel_status: "BOOKED",
      source: "CUSTOMER_PORTAL",
      list_type: "OUTBOUND",
    })
    .select()
    .single();

  if (parcelError || !parcelRow) {
    throw new Error(parcelError?.message || "Could not create parcel record.");
  }

  // 2. Insert the linked customer order into public.orders.
  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .insert({
      parcel_id: bookingId,
      customer_id: customerId,
      origin_hub_id: originHub.id,
      destination_hub_id: destinationHub.id,
      sender_name: input.senderName.trim(),
      receiver_name: input.receiverName.trim(),
      receiver_phone: input.receiverPhone.trim() || "Not provided",
      amount_minor: amountMinor,
      status: "PAID",
      request_id: crypto.randomUUID(),
    })
    .select()
    .single();

  if (orderError || !orderRow) {
    throw new Error(orderError?.message || "Could not create order record.");
  }

  // 3. Record the verified card payment in public.payment_attempts.
  const { error: paymentError } = await supabase.from("payment_attempts").insert({
    order_id: orderRow.id,
    provider: "CARD",
    provider_reference: `PAY-${bookingId}`,
    amount_minor: amountMinor,
    status: "VERIFIED",
  });

  if (paymentError) {
    throw new Error(paymentError.message);
  }

  // 4. Add the initial BOOKED event in public.parcel_events.
  await supabase.from("parcel_events").insert({
    parcel_id: bookingId,
    title: "Booking created",
    hub_code: originHub.code,
    status: "BOOKED",
  });

  // 5. Upload optional parcel photo into the private parcel-photos bucket.
  let photoPath: string | null = null;
  if (input.photoFile) {
    const ext = input.photoFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${customerId}/${bookingId}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("parcel-photos")
      .upload(filePath, input.photoFile, { upsert: true });

    if (uploadError) {
      throw new Error(`Booking saved, but parcel photo upload failed: ${uploadError.message}`);
    }
    photoPath = filePath;
  }

  // 6. Save parcel specs and origin/destination handoff methods into public.customer_parcel_details.
  const { error: specsError } = await supabase.from("customer_parcel_details").upsert({
    parcel_id: bookingId,
    customer_id: customerId,
    weight_kg: input.weightKg,
    dimensions_cm: input.dimensionsCm,
    category: input.category,
    photo_path: photoPath,
    origin_method: input.originMethod,
    destination_method: input.destinationMethod,
  });
  if (specsError) {
    console.warn("Could not save parcel specs to customer_parcel_details:", specsError.message);
  }

  // 7. Notify the customer in public.notifications.
  await addNotification(customerId, {
    title: "Booking confirmed",
    message: `${bookingId} · ${originHub.name} → ${destinationHub.name}`,
    icon: "transit",
    targetPath: `/booking-confirmation?id=${encodeURIComponent(bookingId)}`,
  });

  return toCustomerParcel(parcelRow, orderRow, 0, null, null, {
    parcel_id: bookingId,
    weight_kg: input.weightKg,
    dimensions_cm: input.dimensionsCm,
    category: input.category,
    photo_path: photoPath,
    origin_method: input.originMethod,
    destination_method: input.destinationMethod,
  });
}

// Listen for real-time parcel status and bus GPS updates via Supabase Realtime.
export function subscribeToParcelTracking(
  bookingId: string,
  onUpdate: (updated: CustomerParcel) => void
): () => void {
  const channelName = `parcel-live-${bookingId}-${Math.random().toString(36).slice(2, 7)}`;
  const channel = supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "parcels",
        filter: `id=eq.${bookingId}`,
      },
      async () => {
        const latest = await getParcelByBookingId(bookingId);
        if (latest) onUpdate(latest);
      }
    )
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "trip_locations",
      },
      async () => {
        const latest = await getParcelByBookingId(bookingId);
        if (latest) onUpdate(latest);
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}