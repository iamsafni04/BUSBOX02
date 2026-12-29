// Offline integration tests: run actual conductor clients with isolated HTTP fixtures.
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

process.env.VITE_API_BASE_URL = "https://api.invalid/api/v1/";
process.env.VITE_SUPABASE_URL = "https://auth.invalid";
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
const vite = await createServer({ configFile: false, envDir: false, server: { middlewareMode: true,
  hmr: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: "custom" });
after(() => vite.close());
const service = name => vite.ssrLoadModule("/src/services/" + name + ".ts");
const dashboard = await service("dashboardService");
const auth = await service("conductorAuth");
const pickup = await service("pickupService");
const onboard = await service("onboardManifest");
const hub = await service("hubHandoverService");
const delivery = await service("verifiedDelivery");
const history = await service("deliveryHistoryService");
const tracking = await service("tripTracking");
const incidents = await service("incidentService");
const revenue = await service("revenueStatement");
const support = await service("supportCenter");

globalThis.window = { location: { origin: "https://portal.invalid" } };
const storage = () => {
  const values = new Map();
  return { getItem: k => values.get(k), setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) };
};
globalThis.sessionStorage = storage();
Object.defineProperty(globalThis, "localStorage", { value: storage(), configurable: true });
const session = { id: "c", token: "fixture", name: "Test" };
const signal = new AbortController().signal;
const now = "2026-12-28T08:00:00Z";
const trip = { conductorId: "c", tripNumber: "T1", busRegistration: "B1", title: "A to B", status: "ON_ROUTE",
  parcelCapacity: 2, parcelsOnBoard: 1, handoversAtNextHub: 0, parcelsDelivered: 0, totalParcelValueMinor: 12050,
  stops: ["A","B"].map((name,i) => ({ name, place:name, type:"Hub", plannedAt:now, departedAt:i ? null : now })) };
const parcel = { reference:"BOX", bookingNumber:"BOX", parcelId:"box", tripId:"t", legId:"l", conductorId:"c",
  senderName:"Sender", receiverName:"Receiver", description:"Box", dropLocation:"B", valueMinor:12050,
  receivedAt:now, status:"IN_TRANSIT", version:1, eligible:true, deliveryMethod:"ROADSIDE" };
const manifest = { ...trip, tripId:"t", hubId:"h", hubName:"Hub B", parcels:[parcel] };
let calls, replies;
beforeEach(() => { calls = []; replies = []; });

// No request can leave this process. Inspect the serialized URL, headers and payload.
globalThis.fetch = async (url, options) => {
  const target = new URL(url);
  assert.equal(options.redirect, "error");
  if (target.hostname === "api.invalid") {
    assert.equal(options.headers.Authorization, "Bearer fixture");
    assert.equal(options.cache, "no-store");
  } else assert.equal(target.hostname, "auth.invalid");
  calls.push({ path: target.pathname, method:options.method, key:options.headers["Idempotency-Key"],
    body:options.body && JSON.parse(options.body) });
  assert.ok(replies.length, "Unexpected HTTP request");
  const next = replies.shift();
  return Response.json(next, {status: next.httpStatus ?? 200});
};

test("Auth checks role and active status before storing a session", async () => {
  const token = "sample." + Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+600})).toString("base64url") + ".sample";
  for (const [role,active] of [["CUSTOMER",true],["CONDUCTOR",false],["CONDUCTOR",true]]) {
    replies.push({access_token:token},{id:"c",email:"test@example.invalid"},[{id:"c",role,active,display_name:"Test"}]);
    const login = auth.signIn("test@example.invalid","fixture",false);
    if (role === "CONDUCTOR" && active) assert.equal((await login).id,"c");
    else { replies.push({}); await assert.rejects(login); assert.ok(!sessionStorage.getItem(auth.sessionKey)); }
  }
  auth.clearSession();
  assert.ok(!sessionStorage.getItem(auth.sessionKey));
});

test("Dashboard: valid assignment, no trip, cross-account and capacity errors", async () => {
  const read = () => dashboard.loadCurrentTrip(session.token,session.id,signal);
  replies.push({currentTrip:trip},{currentTrip:null},{currentTrip:{...trip,conductorId:"other"}},
    {currentTrip:{...trip,parcelsOnBoard:3}},{httpStatus:403});
  assert.equal((await read()).nextStop.place,"B");
  assert.equal(calls[0].path,"/api/v1/me/trips");
  assert.equal(dashboard.mapCurrentTrip({currentTrip:{...trip,currentLocation:"B"}},"c").currentLocation,"");
  assert.equal(await read(),null);
  await assert.rejects(read()); await assert.rejects(read()); await assert.rejects(read(),/Access denied/);
});

test("Customer booking, QR prefix and parcel ID must match the returned pickup", async () => {
  const paid = {...parcel,bookingNumber:"BBX-2026-1234",parcelId:"PK-1",status:"BOOKED",paymentStatus:"PAID",spacesLeft:1};
  replies.push(paid,paid,paid);
  assert.equal((await pickup.lookupPickup(session,"PK-1",false,signal)).bookingNumber,paid.bookingNumber);
  assert.equal((await pickup.lookupPickup(session,"BBX-2026-1234|fixture",true,signal)).parcelId,"PK-1");
  await assert.rejects(pickup.lookupPickup(session,"OTHER|fixture",true,signal));
});

test("Paid pickup -> onboard -> verified handover -> empty inventory -> history", async () => {
  const booked = {...parcel,status:"BOOKED",paymentStatus:"PAID",spacesLeft:1};
  const review = {...parcel,challengeId:"challenge",maskedPhone:"***123"};
  const receipt = {...review,eventId:"event",verificationId:"proof",status:"DELIVERED",version:2};
  replies.push(booked,{...receipt,status:"PICKED_UP_ROADSIDE"},{manifest},review,receipt,
    {manifest:{...manifest,parcels:[]}},{manifest:{...manifest,deliveries:[{...receipt,method:"Dispatch",
      deliveredAt:now,deliveryStop:"B",revenueMinor:1234}]}});
  const item = await pickup.lookupPickup(session,"box",false,signal);
  assert.equal(await pickup.recordPickup(session,item,signal),now);
  assert.equal(calls[1].key,item.key);
  assert.equal((await onboard.loadOnboard(session,signal)).trip.totalParcelValueLkr,120.5);
  const checked = await delivery.reviewDelivery(session,"BOX",false,signal);
  assert.ok(await delivery.confirmDelivery(session,checked,"012345",signal));
  assert.equal(calls[4].path,"/api/v1/me/deliveries/confirm");
  assert.equal(calls[4].key,checked.key);
  assert.equal((await onboard.loadOnboard(session,signal)).trip.parcelSpacesLeft,2);
  assert.equal((await history.loadDelivered(session,signal))[0].revenueLkr,12.34);
});

test("Unpaid, full or already collected parcels cannot be picked up", async () => {
  for (const change of [{paymentStatus:"PENDING"},{spacesLeft:0},{status:"IN_TRANSIT"}]) {
    replies.push({...parcel,status:"BOOKED",paymentStatus:"PAID",spacesLeft:1,...change});
    assert.equal(await pickup.lookupPickup(session,"BOX",false,signal),null);
  }
  assert.ok(calls.every(c => c.path.endsWith("/lookup")));
});

test("Invalid OTP, stale version and mismatched receipt never confirm delivery", async () => {
  replies.push({...parcel,challengeId:"c1",maskedPhone:"***123"},{status:"REJECTED",reason:"INVALID_OTP"});
  const item = await delivery.reviewDelivery(session,"BOX",false,signal);
  await assert.rejects(delivery.confirmDelivery(session,item,"123",signal));
  assert.equal(await delivery.confirmDelivery(session,item,"123456",signal),false);
  for (const change of [{version:1},{tripId:"wrong"},{challengeId:"wrong"},{httpStatus:503}]) {
    replies.push({...parcel,challengeId:"c1",eventId:"e",verificationId:"v",version:2,status:"DELIVERED",...change});
    await assert.rejects(delivery.confirmDelivery(session,item,"123456",signal));
  }
  assert.ok(calls.every(c => !c.path.includes("handling-events")));
});

test("Hub reads distinguish unload from receipt and reject duplicate inventory", async () => {
  const row = {...parcel,hubId:"h"};
  replies.push({manifest:{...manifest,parcels:[row]}},{manifest:{...manifest,parcels:[
    {...row,receivedAt:null,unloadedAt:now},{...row,reference:"B2",receiptId:"r",status:"AT_TRANSFER_HUB"}]}},
    {manifest:{...manifest,parcels:[parcel,parcel]}},{manifest:{...manifest,parcels:[{...parcel,tripId:"other"}]}});
  assert.equal((await hub.loadHubHandover(session,signal,"receive")).batch.received.length,1);
  const {batch} = await hub.loadHubHandover(session,signal,"dispatch");
  assert.equal(batch.waiting.length,1); assert.equal(batch.received.length,1);
  await assert.rejects(onboard.loadOnboard(session,signal)); await assert.rejects(onboard.loadOnboard(session,signal));
  assert.ok(calls.every(c => c.method === "GET"));
});

test("GPS stops on trip changes and ignores stale fixes", async () => {
  const fix = {timestamp:Date.now(),coords:{latitude:7,longitude:81,accuracy:5,heading:270}};
  replies.push({currentTrip:trip},{currentTrip:trip},{currentTrip:trip},
    {saved:true,tripNumber:"T1",conductorId:"c",recordedAt:new Date(fix.timestamp).toISOString()});
  assert.equal(await tracking.shareFix(session,{...trip,tripNumber:"T2"},fix,signal),"ended");
  assert.equal(await tracking.shareFix(session,trip,{...fix,timestamp:0},signal),"stale");
  assert.equal(await tracking.shareFix(session,trip,fix,signal),"saved");
  assert.equal(calls.length,4); assert.equal(calls[3].body.headingDeg,-90);
});

test("Bus replacement stops GPS before sending coordinates even on the same trip", async () => {
  replies.push({currentTrip:{...trip,busRegistration:"B2"}});
  const fix = {timestamp:Date.now(),coords:{latitude:7,longitude:81,accuracy:5,heading:0}};
  assert.equal(await tracking.shareFix(session,trip,fix,signal),"ended");
  assert.deepEqual(calls.map(call => call.method), ["GET"]);
});

test("Uncertain delivery history cannot switch trips or repeat the OTP write", async () => {
  const record = {manifest:{conductorId:"c",tripId:"t",deliveries:[]}};
  replies.push(record, record);
  await assert.rejects(history.loadDelivered(session,signal,"old-trip"));
  assert.deepEqual(await history.loadDelivered(session,signal,"t"), []);
  assert.deepEqual(calls.map(call => call.method), ["GET","GET"]);
});

test("Incident submissions reject another conductor's receipt and preserve retry key", async () => {
  const draft = {kind:"PARCEL",reference:"BOX",issue:"Damaged",tripNumber:"T1",tripId:"t",location:"A",details:"Torn"};
  const report = {...draft,id:"r",conductorId:"c",createdAt:now,resolvedAt:null};
  replies.push({report:{...report,conductorId:"other"}},{report},{tripNumber:"T1",reports:[report]});
  await assert.rejects(incidents.submitIncident(session,draft,"same",signal));
  await incidents.submitIncident(session,draft,"same",signal);
  assert.equal(calls[0].key,calls[1].key);
  assert.equal((await incidents.loadIncidents(session,"T1",signal))[0].id,"r");
});

test("Ledger excludes settlements, rejects duplicated deductions and wrong accounts", () => {
  const conductorId = "sample";
  const statement = revenue.readStatement({ conductorId, entries: [
    { conductorId, id: "1", eventId: "a", kind: "DELIVER", reference: "BBX-2026-1043", stop: "Dambulla",
      method: "Receiver OTP", occurredAt: "2026-12-28T06:20:00Z", amountMinor: 18550 },
    { conductorId, id: "2", eventId: "b", kind: "DELIVER", reference: "BBX-2026-1044", stop: "Galewala",
      method: "Bill QR", occurredAt: "2026-12-28T05:40:00Z", amountMinor: 12000 },
    { conductorId, id: "3", exceptionId: "c", kind: "PENALTY", reference: "BBX-2026-1032",
      reason: "Damaged parcel", occurredAt: "2026-12-28T07:15:00Z", amountMinor: 4500 },
  ], settlements: [
    { recipientProfileId: conductorId, category: "CONDUCTOR_PAYOUT", reference: "PAY-002", status: "PENDING",
      amountMinor: 26050, createdAt: "2026-12-28T08:00:00Z" },
    { recipientProfileId: conductorId, category: "CONDUCTOR_PAYOUT", reference: "PAY-001", status: "PAID",
      amountMinor: 75000, settledAt: "2026-12-21T08:00:00Z" },
  ] }, conductorId);
  assert.equal(statement.netRevenueLkr,260.5);
  const entry = {kind:"PENALTY",exceptionId:"x",conductorId:"c",amountMinor:101,id:"p",reason:"Damage",occurredAt:now};
  const read = entries => revenue.readStatement({conductorId:"c",entries,settlements:[]},"c");
  assert.equal(read([entry]).netRevenueLkr,-1.01);
  assert.throws(()=>read([entry,{...entry,id:"p2"}]));
  assert.throws(()=>read([{...entry,conductorId:"other"}]));
});

test("Inbox ownership and matching profile save receipt are mandatory", async () => {
  const data = {profile:{displayName:"Test",phone:""},preferences:{tripUpdates:true,parcelHandovers:true,complaintUpdates:true},conductorId:"c",complaints:[],notifications:[]};
  const change = {action:"PROFILE",profile:data.profile};
  replies.push({...data,notifications:[{conductorId:"other"}]},data,{...data,requestId:"key"});
  await assert.rejects(support.requestCenter(session,signal));
  await assert.rejects(support.requestCenter(session,signal,change,"key"));
  assert.equal((await support.requestCenter(session,signal,change,"key")).profile.displayName,data.profile.displayName);
});

test("Live checks isolate failures and never write or display records", async () => {
  const { checkLiveReads } = await service("liveChecks");
  replies = [{ currentTrip: trip }, { httpStatus: 500 }, {}, ...Array(4).fill({ manifest: null }),
    { tripNumber: "T1", reports: [] }];
  const rows = await checkLiveReads(session, new AbortController().signal);
  assert.equal(calls.length, 8);
  assert.ok(calls.every(call => call.method === "GET"));
  assert.ok(rows.includes("Revenue: failed"));
  assert.ok(rows.includes("Incidents: passed"));
  assert.ok(!rows.join().includes(trip.tripNumber));
});

test("No assignment skips trip reads but still checks the account", async () => {
  const { checkLiveReads } = await service("liveChecks");
  replies = [{ currentTrip: null }, {}, {}];
  const rows = await checkLiveReads(session, new AbortController().signal);
  assert.equal(calls.length, 3);
  assert.match(rows.at(-1), /skipped/);
});
