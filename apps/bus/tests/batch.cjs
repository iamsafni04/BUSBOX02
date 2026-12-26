// Exercise the bulk workflow on an isolated database with fictional user records.
const {fixture,asUser,id}=require("./database.cjs");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const sql=f=>fs.readFileSync(path.join(__dirname,"../sql",f+".sql"),"utf8");
async function test(){
 const db=await fixture();
 try{
  await db.exec(sql("09-reference"));
  await db.exec("ALTER TABLE profiles ADD COLUMN email text; ALTER TABLE bus_operators ADD COLUMN company_name text, ADD COLUMN approved_by uuid, ADD COLUMN approved_at timestamptz; CREATE TABLE auth.users(id uuid,email text,email_confirmed_at timestamptz,deleted_at timestamptz,raw_app_meta_data jsonb)");
  for(const [i,d] of require("../src/services/depotLogins.json").entries()){
   await db.query("INSERT INTO auth.users VALUES($1,$2,now(),null,$3)",[d.code==="BT"?"dbfb1f67-af61-4dee-af1a-798674795ffd":id(200+i),d.email,JSON.stringify({busbox_setup_depot:d.code,busbox_batch:d.code==="BT"?null:"depot-v1"})]);
  }
  await db.exec(sql("14-link-bt"));
  await db.exec(sql("15-depot-batch"));
  const seed=async()=> (await db.exec(sql("17-route-stops"))).find(r=>r.rows.length).rows;
  assert.equal((await db.exec(sql("16-check-stops")))[0].rows[0].pending_candidates,109);
  assert.ok((await seed()).every(r=>r.stops_added===0));
  const review=async(n,ids)=>(await asUser(db,n,"select bus_review_batch($1) as rows",[ids]))[0].rows;
  await assert.rejects(review(1,[]),e=>e.code==="42501");
  const ids=(await review(5,[])).map(r=>r.uid);
  assert.equal(ids.length,109);
  await assert.rejects(review(5,[ids[0],id(6)]));
  assert.equal((await review(5,[])).length,109);
  assert.equal((await review(5,ids)).length,0);
  assert.deepEqual((await seed()).map(r=>r.stops_added),[2,2,2,2]);
  assert.ok((await seed()).every(r=>r.stops_added===0));
  assert.equal((await db.exec(sql("16-check-stops")))[0].rows[0].stops,8);
  const routes=await db.query(`SELECT r.name,d.code,string_agg(s.roadside_name,' → ' ORDER BY s.position) AS path
    FROM routes r JOIN route_stops s ON s.route_id=r.id JOIN bus_route_targets t ON t.route_id=r.id
    JOIN bus_depots d ON d.operator_id=t.destination_id GROUP BY r.name,d.code ORDER BY d.code`);
  assert.deepEqual(routes.rows.map(r=>r.code),["BT","JF","KN","TM"]);
  assert.ok(routes.rows.every(r=>r.path===r.name));
  console.log("PASS pending guard, ordered endpoints, destination links and repeat import");
  await db.exec(sql("15-depot-batch"));
  assert.equal((await review(5,[])).length,0);
  assert.equal((await db.query("select count(*)::int n from bus_operators where approved_by=$1",[id(5)])).rows[0].n,109);
  console.log("PASS 109 approvals, linked depots, non-admin denial, rollback and rerun");
 }finally{await db.close();}
}
test().catch(e=>{console.error(e.message,e.where);process.exitCode=1});
