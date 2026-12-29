// Check the local depot aliases and fleet permissions without modifying any bus.
const assert=require("node:assert/strict");
const users=require("../src/services/depotLogins.json");
async function request(path,body,token){
 const response=await fetch("http://localhost:3005/training/"+path,{method:"POST",headers:{apikey:"local","Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(body)});
 assert.equal(response.status,200,path+" "+response.status);
 return response.json();
}
(async()=>{
 const ids=new Set();
 for(const {email,code} of [...users,{email:"admin@busbox.lk",code:"ADMIN"}]){
   const auth=await request("auth/v1/token",{email,password:"practice"});
   ids.add(auth.user.id);
   const directory=await request("rest/v1/rpc/bus_fleet_directory",{},auth.access_token);
   assert.ok(directory.vehicles.length>=110);
   if(code==="ADMIN")assert.equal(directory.depots.length,109);
   else {
     assert.equal(directory.depots.length,1);
     assert.ok(directory.depots[0].name.endsWith("("+code+")"));
   }
 }
 assert.equal(ids.size,110);
 console.log("PASS 109 depot identities, admin, network visibility and registration scope");
})().catch(e=>{console.error(e);process.exitCode=1});
