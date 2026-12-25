// Run the actual BusBox migrations in a disposable PostgreSQL instance.
const { PGlite } = require("@electric-sql/pglite");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const id = n => "00000000-0000-4000-8000-"+String(n).padStart(12,"0");

// Seed two independent depots and staff for access and overlap checks.
async function fixture() {
  const db = new PGlite();
  for (const file of ["fixture.sql","../sql/05-atheef-bus-management.sql","../sql/06-bus-dispatch.sql"])
    await db.exec(fs.readFileSync(path.join(__dirname,file),"utf8"));
  for (const [n,role] of ["BUS_OPERATOR","BUS_OPERATOR","CONDUCTOR","CONDUCTOR","ADMIN","CUSTOMER","CONDUCTOR","CONDUCTOR"].entries())
    await db.query("INSERT INTO profiles VALUES ($1,$2,$3,$4)",[id(n+1),"Sample "+(n+1),role,n!==6]);
  for(const n of [1,2]) {
    await db.query("INSERT INTO bus_operators VALUES ($1,'APPROVED')",[id(n)]);
    await db.query("INSERT INTO bus_depots VALUES ($1,$2,$3)",[id(n),"D"+n,n===1?"Batticaloa":"Colombo"]);
    await db.query("INSERT INTO bus_depot_conductors VALUES ($1,$2)",[id(n),id(n+2)]);
    await db.query("INSERT INTO buses(id,operator_id,plate_number,parcel_capacity) VALUES ($1,$2,$3,24)",[id(10+n),id(n),"TEST-00"+n]);
    await db.query("INSERT INTO routes VALUES ($1,$2,$3)",[id(20+n),id(n),n===1?"Batticaloa → Colombo":"Colombo → Batticaloa"]);
  }
  await db.query("INSERT INTO bus_depot_conductors VALUES ($1,$2),($1,$3)",[id(1),id(7),id(8)]);
  await db.query("INSERT INTO buses(id,operator_id,plate_number,parcel_capacity) VALUES ($1,$2,'TEST-003',18)",[id(13),id(1)]);
  return db;
}

// Identity is injected only by the local test harness.
async function asUser(db,n,sql,params=[]) {
  return db.transaction(async tx=>{
    await tx.exec("SET LOCAL ROLE authenticated");
    await tx.query("SELECT set_config('test.uid',$1,true)",[id(n)]);
    return (await tx.query(sql,params)).rows;
  });
}

async function testDatabase() {
  const db=await fixture();
  try {
    // Validate the lead's templates only against test identities and dates.
    const template = name => fs.readFileSync(path.join(__dirname,"../sql",name),"utf8");
    await db.exec(template("07-depot-link.sql")
      .replace("v_operator uuid := NULL","v_operator uuid := '"+id(1)+"'")
      .replace("v_conductor uuid := NULL","v_conductor uuid := '"+id(3)+"'")
      .replace("v_code text := NULL","v_code text := 'D1'")
      .replace("v_name text := NULL","v_name text := 'Batticaloa'"));
    await db.exec(template("08-timetable-import.sql")
      .replace("v_operator uuid := NULL","v_operator uuid := '"+id(1)+"'")
      .replace("v_route uuid := NULL","v_route uuid := '"+id(21)+"'")
      .replace("v_number text := NULL","v_number text := 'TEST'")
      .replace("v_days smallint[] := NULL","v_days smallint[] := ARRAY[1,2]")
      .replace("v_departure time := NULL","v_departure time := '08:00'")
      .replace("v_arrival time := NULL","v_arrival time := '12:00'")
      .replace("v_from date := NULL","v_from date := current_date")
      .replace("v_source text := NULL","v_source text := 'https://example.test'"));
    assert.equal((await asUser(db,1,"SELECT * FROM bus_timetable_entries")).length,2);
    assert.equal((await asUser(db,2,"SELECT * FROM bus_timetable_entries")).length,0);
    const ops = async n => (await asUser(db,n,"SELECT bus_operations() AS state"))[0].state;
    const assign = (n,b,r,c,h=1) => asUser(db,n,
      "SELECT bus_assign($1,$2,$3,now()+$4::int*interval '1 hour',now()+($4::int+2)*interval '1 hour') AS trip",
      [id(b),id(r),id(c),h]);
    const blocked = (promise,code="42501") => assert.rejects(promise,e=>e.code===code);
    assert.equal((await ops(1)).conductors.length,2);
    assert.equal((await ops(2)).fleet.length,1);
    await blocked(ops(6));
    await db.query("UPDATE bus_operators SET approval_status='SUSPENDED' WHERE profile_id=$1",[id(2)]);
    await blocked(ops(2));
    await blocked(assign(2,12,22,4));
    await blocked(asUser(db,2,"INSERT INTO routes(operator_id,name) VALUES(auth.uid(),'Restricted')"));
    await db.query("UPDATE bus_operators SET approval_status='APPROVED' WHERE profile_id=$1",[id(2)]);
    await blocked(assign(1,12,21,3));
    await blocked(assign(1,11,22,3));
    await blocked(assign(1,11,21,4));
    await blocked(assign(1,11,21,7));
    await blocked(assign(1,11,21,3,-1),"22023");
    const [{trip}]=await assign(1,11,21,3);
    await blocked(assign(1,11,21,8),"23505");
    await blocked(assign(1,13,21,3),"23505");
    await blocked(asUser(db,2,"SELECT bus_cancel($1)",[trip]));
    await blocked(asUser(db,1,"SELECT bus_maintenance($1,'Check')",[id(11)]),"23505");
    await asUser(db,1,"SELECT bus_maintenance($1,'Check')",[id(13)]);
    await blocked(assign(1,13,21,8),"23505");
    await asUser(db,1,"SELECT bus_maintenance($1,null)",[id(13)]);
    const [{trip:second}]=await assign(1,13,21,8);
    await asUser(db,1,"SELECT bus_cancel($1)",[second]);
    await db.query("INSERT INTO parcel_legs VALUES ($1)",[trip]);
    await blocked(asUser(db,1,"SELECT bus_cancel($1)",[trip]),"23503");
    await db.query("INSERT INTO trip_locations VALUES ($1,7,80,now()-interval '3 minutes',10),($1,7.7,81.7,now(),45)",[trip]);
    await db.query("INSERT INTO breakdown_reports(trip_id,location,description) VALUES ($1,'Test','Flat tyre')",[trip]);
    const row=(await ops(1)).trips.find(t=>t.id===trip);
    assert.equal(row.gps.heading_deg,45);
    assert.equal(row.incident.description,"Flat tyre");
    assert.equal((await ops(2)).trips.length,0);
    assert.equal((await asUser(db,5,"SELECT * FROM bus_admin_overview()")).length,2);
    assert.equal((await asUser(db,1,"SELECT * FROM bus_admin_overview()")).length,0);
    console.log("PASS: depot isolation, staff roles, trip conflicts, cancellation, workshop, GPS, incidents and admin overview");
  } finally { await db.close(); }
}
module.exports={fixture,asUser,id};
if(require.main===module) testDatabase().catch(e=>{ console.error(e.message,e.code,e.stack); process.exitCode=1; });
