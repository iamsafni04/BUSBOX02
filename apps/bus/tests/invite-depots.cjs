// Server-side operator invitations. No access grants, password changes or admin invitations.
const directory=require("../src/services/depotLogins.json");
const {createClient}=require("@supabase/supabase-js");
async function main(){
  const [option,...codes]=process.argv.slice(2);
  if(!["--preview","--invite"].includes(option))throw Error("Use --preview or --invite with verified depot codes.");
  const selected=codes.length?[...new Set(codes)].map(code=>directory.find(row=>row.code===code)):directory;
  if(selected.some(row=>!row||!/^([a-z0-9]+)@busbox\.lk$/.test(row.email)))throw Error("Unknown depot or email.");
  if(option==="--preview"){console.table(selected);return;}
  if(!codes.length)throw Error("Specify only verified mailbox codes.");
  const key=process.env.BUSBOX_SERVER_KEY;
  if(!key?.startsWith("sb_secret_"))throw Error("Missing server secret. Use a rotated server-only key.");
  const client=createClient("https://bocmvxbytzdolamghxug.supabase.co",key,{auth:{persistSession:false,autoRefreshToken:false}});
  for(const {code,email} of selected){
    const {error}=await client.auth.admin.inviteUserByEmail(email);
    if(error)throw Error(code+" stopped: "+(error.code||error.status||"invite failed"));
    console.log(code,"invited");
  }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
