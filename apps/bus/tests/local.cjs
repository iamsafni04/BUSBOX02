// Isolated practice portal. Only listens on loopback and never contacts Supabase.
const {fixture,asUser,id}=require("./database.cjs");
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const root=path.resolve(__dirname,"..");

// Add a clearly labelled sample phone fix and an incident to the practice view.
async function seed(db) {
  await db.query("INSERT INTO trips VALUES ($1,'SAMPLE-GPS',$2,now()-interval '1 hour',now()+interval '1 hour','ON_ROUTE')",[id(31),id(21)]);
  await db.query("INSERT INTO trip_assignments VALUES ($1,$2,$3)",[id(31),id(13),id(8)]);
  await db.query("INSERT INTO trip_locations VALUES ($1,7.71,81.69,now(),-45)",[id(31)]);
  await db.query("INSERT INTO breakdown_reports(trip_id,location,description) VALUES ($1,'Sample stop','Inspect tyre')",[id(31)]);
}

// Allowlist each operation so the practice server cannot execute arbitrary SQL.
async function start(port=3015) {
  const db=await fixture();
  await seed(db);
  const tokens=new Map();
  const {build,preview}=await import("vite");
  process.env.VITE_BUS_MODE="live";
  process.env.VITE_SUPABASE_URL="/training";
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY="local";
  const config={root,build:{outDir:"node_modules/.bus-training"},logLevel:"error"};
  await build(config);
  const server=await preview({...config,preview:{host:"127.0.0.1",port,strictPort:true},plugins:[{
    name:"bus-training",
    configurePreviewServer(server) {
      server.middlewares.use("/training",async(req,res)=>{
        const send=(value,status=200)=>{
          res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});
          res.end(JSON.stringify(value));
        };
        try {
          if(!/^127\.0\.0\.1:\d+$/.test(req.headers.host) ||
            (req.headers.origin && req.headers.origin!=="http://"+req.headers.host) ||
            req.headers.apikey!=="local") return send({},403);
          const url=new URL(req.url,"http://127.0.0.1");
          const name=url.pathname.split("/").pop();
          let raw="";
          for await (const chunk of req) {raw+=chunk; if(raw.length>8192)return send({},413);}
          const b=JSON.parse(raw||"{}");
          const eq=k=>url.searchParams.get(k)?.slice(3);
          if(name==="token") {
            const n=["","batticaloa@example.test","colombo@example.test"].indexOf(b.email);
            if(n<1||b.password!=="practice")return send({},400);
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
            profiles:["SELECT id FROM profiles WHERE active AND role='BUS_OPERATOR'"],
            buses:["SELECT * FROM buses WHERE operator_id=auth.uid() ORDER BY created_at DESC"],
            routes:["SELECT * FROM routes ORDER BY name"],
            route_stops:["SELECT * FROM route_stops WHERE route_id=$1 ORDER BY position",eq("route_id")],
            bus_timetable_entries:["SELECT * FROM bus_timetable_entries WHERE route_id=$1",eq("route_id")]
          };
          const post={
            buses:["INSERT INTO buses(operator_id,plate_number,parcel_capacity) VALUES(auth.uid(),$1,$2) RETURNING *",b.plate_number,b.parcel_capacity],
            routes:["INSERT INTO routes(operator_id,name) VALUES(auth.uid(),$1) RETURNING *",b.name],
            route_stops:["INSERT INTO route_stops(route_id,position,roadside_name) VALUES($1,$2,$3) RETURNING *",b.route_id,b.position,b.roadside_name],
            bus_operations:["SELECT bus_operations() AS result"],
            bus_assign:["SELECT bus_assign($1,$2,$3,$4,$5) AS result",b.p_bus,b.p_route,b.p_conductor,b.p_departure,b.p_arrival],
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
  }]});
  console.log("Practice only:",server.resolvedUrls.local[0]);
  return {server,db};
}
module.exports={start};
if(require.main===module)start().catch(e=>{console.error(e.message);process.exitCode=1;});
