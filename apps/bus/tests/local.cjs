// Isolated practice portal. Only listens on loopback and never contacts Supabase.
const {fixture,asUser,id}=require("./database.cjs");
const path=require("node:path");
const {readFileSync}=require("node:fs");
const {randomUUID}=require("node:crypto");
const root=path.resolve(__dirname,"..");

const depots=require("../src/services/depots.json");
const logins=require("../src/services/depotLogins.json");
const accounts=new Map([["batticaloa",1],["colombo",2],["kandy",9]]);
// Local operators, vehicles and capacities are fictional. The directory is independent.
async function directory(db){
  await db.exec(require("node:fs").readFileSync(path.join(root,"sql/09-reference.sql"),"utf8"));
  for(const [i,d] of depots.entries()){
    const n=({BT:1,MK:2,KN:9})[d.code]||100+i;
    accounts.set(d.code.toLowerCase(),n);
    if(n<=2){
      await db.query("UPDATE bus_depots SET code=$1 WHERE operator_id=$2",[d.code,id(n)]);
      await db.query("UPDATE buses SET plate_number=$1 WHERE id=$2",[d.plate,id(n+10)]);
      continue;
    }
    await db.query("INSERT INTO profiles VALUES ($1,$2,'BUS_OPERATOR',true),($3,$4,'CONDUCTOR',true)",[id(n),d.name,id(n+300),"Local conductor "+d.code]);
    await db.query("INSERT INTO bus_operators VALUES ($1,'APPROVED')",[id(n)]);
    await db.query("INSERT INTO bus_depots VALUES ($1,$2,$3)",[id(n),d.code,d.name]);
    await db.query("INSERT INTO bus_depot_conductors VALUES ($1,$2)",[id(n),id(n+300)]);
    await db.query("INSERT INTO buses(operator_id,plate_number,parcel_capacity) VALUES ($1,$2,24)",[id(n),d.plate]);
  }
  await db.query("UPDATE buses SET plate_number='EP 3456' WHERE id=$1",[id(13)]);
  await db.query("UPDATE routes SET name='48-1 Batticaloa → Colombo' WHERE id=$1",[id(21)]);
  await db.query("UPDATE routes SET name='48-1 Colombo → Batticaloa' WHERE id=$1",[id(22)]);
  await db.query("INSERT INTO routes(operator_id,name) VALUES ($1,'1 Colombo → Kandy'),($2,'1 Kandy → Colombo'),($1,'49 Colombo → Trincomalee'),($1,'87 Colombo → Jaffna')",[id(2),id(9)]);
  await db.exec(`INSERT INTO bus_route_targets SELECT r.id,d.operator_id FROM routes r JOIN bus_depots d
    ON d.code=CASE split_part(r.name,' → ',2) WHEN 'Kandy' THEN 'KN' WHEN 'Colombo' THEN 'MK'
    WHEN 'Batticaloa' THEN 'BT' WHEN 'Trincomalee' THEN 'TM' WHEN 'Jaffna' THEN 'JF' END`);
}

// Add a clearly labelled sample phone fix and an incident to the practice view.
async function seed(db) {
  await db.query("INSERT INTO trips VALUES ($1,'SAMPLE-GPS',$2,now()-interval '1 hour',now()+interval '1 hour','ON_ROUTE')",[id(31),id(21)]);
  await db.query("INSERT INTO trip_assignments VALUES ($1,$2,$3)",[id(31),id(13),id(8)]);
  await db.query("INSERT INTO trip_locations VALUES ($1,7.71,81.69,now(),-45)",[id(31)]);
  await db.query("INSERT INTO breakdown_reports(trip_id,location,description) VALUES ($1,'Sample stop','Inspect tyre')",[id(31)]);
}

// Give the existing practice routes ordered stops, including the two practice return routes.
async function installPracticeStops(db) {
  const {done}=(await db.query("SELECT to_regclass('public.local_stop_seed_v1') AS done")).rows[0];
  if(done)return;
  await db.exec(readFileSync(path.join(root,"sql/18-stop-reference.sql"),"utf8"));
  await db.transaction(async tx=>{
    await tx.exec(`
      WITH added AS (
        INSERT INTO routes(operator_id,name)
        SELECT operator_id,'EX-1-1 Matara → Maharagama' FROM bus_depots WHERE code='MT'
        ON CONFLICT (operator_id,name) DO NOTHING
        RETURNING id
      )
      INSERT INTO bus_route_targets(route_id,destination_id)
      SELECT added.id,d.operator_id FROM added CROSS JOIN bus_depots d WHERE d.code='MH';

      WITH practice(route_number, label, depot, reverse) AS (
        VALUES ('1','1 Colombo → Kandy','MK',false),
          ('1','1 Kandy → Colombo','KN',true),
          ('48-1','48-1 Colombo → Batticaloa','MK',false),
          ('48-1','48-1 Batticaloa → Colombo','BT',true),
          ('49','49 Colombo → Trincomalee','MK',false),
          ('87','87 Colombo → Jaffna','MK',false),
          ('EX-1-1','EX-1-1 Matara → Maharagama','MT',false)
      )
      INSERT INTO route_stops(route_id,position,roadside_name)
      SELECT r.id, row_number() OVER (
        PARTITION BY r.id ORDER BY CASE WHEN p.reverse THEN -s.position ELSE s.position END
      ), s.stop_name
      FROM practice p
      JOIN bus_depots d ON d.code=p.depot
      JOIN routes r ON r.name=p.label AND r.operator_id=d.operator_id
      JOIN bus_stop_reference_v1 s ON s.route_number=p.route_number
      WHERE NOT EXISTS (SELECT FROM route_stops existing WHERE existing.route_id=r.id);

      CREATE TABLE public.local_stop_seed_v1 (installed boolean);
    `);
  });
}

// Allowlist each operation so the practice server cannot execute arbitrary SQL.
async function start(port=3016) {
  const db=await initialize();
  const {build,preview}=await import("vite");
  process.env.VITE_BUS_MODE="live";
  process.env.VITE_SUPABASE_URL="/training";
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY="local";
  const config={root,build:{outDir:"node_modules/.bus-training"},logLevel:"error"};
  await build(config);
  const server=await preview({...config,preview:{host:"127.0.0.1",port,strictPort:true},plugins:[{
    name:"bus-training",
    configurePreviewServer(server) {
      mount(server,Promise.resolve(db));
    }
  }]});
  console.log("Practice only:",server.resolvedUrls.local[0]);
  return {server,db};
}
// The development server retains local records between restarts.
async function initialize(folder){
  const db=await fixture(folder);
  if(!(await db.query("SELECT to_regprocedure('public.bus_fleet_directory()') AS installed")).rows[0].installed)
    await db.exec(require("node:fs").readFileSync(path.join(root,"sql/11-fleet-access.sql"),"utf8"));
  if(!(await db.query("SELECT to_regclass('public.local_ready') AS done")).rows[0].done){
    await directory(db);
    await seed(db);
    await db.exec(readFileSync(path.join(__dirname,"staff.sql"),"utf8"));
    await db.exec("CREATE TABLE local_ready(id int)");
  }
  for(const {code,operator_id} of (await db.query("SELECT code,operator_id FROM bus_depots")).rows)
    accounts.set(code.toLowerCase(),Number(operator_id.slice(-12)));
  await installPracticeStops(db);
  await db.exec(readFileSync(path.join(__dirname,"practice-roster.sql"),"utf8"));
  return db;
}

// Handle requests on the same loopback origin as Vite.
function mount(server,ready){
  const tokens=new Map();
  server.middlewares.use("/training",async(req,res)=>{
    const send=(value,status=200)=>{
      res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});
      res.end(JSON.stringify(value));
    };
    try {
      if(!/^(?:127\.0\.0\.1|localhost):\d+$/.test(req.headers.host) ||
    (req.headers.origin && req.headers.origin!=="http://"+req.headers.host) ||
    req.headers.apikey!=="local") return send({},403);
      const url=new URL(req.url,"http://127.0.0.1");
      const name=url.pathname.split("/").pop();
      let raw="";
      for await (const chunk of req) {raw+=chunk; if(raw.length>8192)return send({},413);}
      const b=JSON.parse(raw||"{}");
      const eq=k=>url.searchParams.get(k)?.slice(3);
      const db=await ready;
      if(name==="token") {
    const email=String(b.email).trim().toLowerCase();
    const login=logins.find(row=>row.email===email);
    const n=login?accounts.get(login.code.toLowerCase()):email==="admin@busbox.lk"?5:
      email==="colombo@busbox.lk"?2:email==="kandy@busbox.lk"?9:
      email.endsWith("@example.test")?accounts.get(email.split("@")[0]):null;
    if(!n||b.password!=="practice")return send({},400);
    const token=randomUUID();
    tokens.set(token,n);
    return send({access_token:token,user:{id:id(n)},expires_in:3600});
      }
      const token=req.headers.authorization?.slice(7);
      const n=tokens.get(token);
      if(!n)return send({},401);
      if(name==="logout"){ tokens.delete(token);return send({},204); }
      const query=(sql,...args)=>asUser(db,n,sql,args);
      const read={
    profiles:["SELECT id,role FROM profiles WHERE id=auth.uid() AND active AND role IN ('BUS_OPERATOR','ADMIN')"],
    buses:["SELECT * FROM buses WHERE operator_id=auth.uid() ORDER BY created_at DESC"],
    routes:["SELECT * FROM routes ORDER BY name"],
    route_stops:["SELECT * FROM route_stops WHERE route_id=$1 ORDER BY position",eq("route_id")],
    bus_timetable_entries:["SELECT * FROM bus_timetable_entries WHERE route_id=$1",eq("route_id")]
      };
      const post={
    buses:["INSERT INTO buses(operator_id,plate_number,parcel_capacity) VALUES(auth.uid(),$1,$2) RETURNING *",b.plate_number,b.parcel_capacity],
    routes:["INSERT INTO routes(operator_id,name) VALUES(auth.uid(),$1) RETURNING *",b.name],
    route_stops:["INSERT INTO route_stops(route_id,position,roadside_name) VALUES($1,$2,$3) RETURNING *",b.route_id,b.position,b.roadside_name],
    bus_fleet_directory:["SELECT bus_fleet_directory() AS result"],
    bus_save_vehicle:["SELECT bus_save_vehicle($1,$2,$3,$4) AS result",b.p_bus,b.p_depot,b.p_plate,b.p_capacity],
    bus_roster:["SELECT bus_roster() AS result"],
      bus_save_staff:["SELECT bus_save_staff($1::jsonb) AS result",JSON.stringify(b.p_record)],
      bus_operations:["SELECT bus_operations() AS result"],
    bus_assign:["SELECT bus_assign($1,$2,$3,$4,$5,$6) AS result",b.p_bus,b.p_route,b.p_conductor,b.p_departure,b.p_arrival,b.p_destination],
    bus_transfer_step:["SELECT bus_transfer_step($1,$2) AS result",b.p_trip,b.p_action],
    bus_maintenance:["SELECT bus_maintenance($1,$2) AS result",b.p_bus,b.p_reason],
    bus_cancel:["SELECT bus_cancel($1) AS result",b.p_trip]
      };
      const patch={buses:["UPDATE buses SET parcel_capacity=$1 WHERE id=$2 RETURNING *",b.parcel_capacity,eq("id")]};
      const op=({GET:read,POST:post,PATCH:patch})[req.method]?.[name];
      if(!Array.isArray(op))return send({},404);
      const rows=await query(...op);
      return send(rows[0]?.result ?? rows);
    } catch(e) {
      return send({},e.code==="42501"?403:["23503","23505"].includes(e.code)?409:400);
    }
  });
}
module.exports={start,initialize,mount};
if(require.main===module)start().catch(e=>{console.error(e.message);process.exitCode=1;});
