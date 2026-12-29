// Run on a trusted Windows workstation. This never approves accounts or resets passwords.
const fs=require("node:fs"), path=require("node:path"),crypto=require("node:crypto");
const {spawnSync}=require("node:child_process");
const {createClient}=require("@supabase/supabase-js");
const {hidden}=require("./setup-depot.cjs");
const list=require("../src/services/depotLogins.json");
const target="bocmvxbytzdolamghxug";
const folder=path.join(process.env.LOCALAPPDATA||"","BusBox",target);

// Protect the local credentials with the current Windows user's DPAPI key.
function protect(value,read=false){
 const action=read?"$s=ConvertTo-SecureString $v;[Net.NetworkCredential]::new('',$s).Password":
 "ConvertFrom-SecureString (ConvertTo-SecureString $v -AsPlainText -Force)";
 const r=spawnSync("powershell.exe",["-NoProfile","-NonInteractive","-Command","$ErrorActionPreference='Stop';$v=[Console]::In.ReadToEnd();"+action],{input:value,encoding:"utf8",windowsHide:true});
 if(r.status!==0||!r.stdout.trim())throw Error("Windows credential protection failed.");
 return r.stdout.trim();
}
async function main(){
 const mode=process.argv[2];
 if(list.length!==109||new Set(list.map(d=>d.email)).size!==109||new Set(list.map(d=>d.code)).size!==109||
 list.some(d=>!(/^[A-Z]+$/.test(d.code))||d.email!==d.depot.toLowerCase().replace(/[^a-z0-9]/g,"")+"@busbox.lk"))throw Error("Directory mismatch");
 const rows=list.filter(d=>d.code!=="BT");
 console.log(target,rows.length,"candidate logins. BT excluded.");
 if(mode==="--check"){
   const sample=crypto.randomBytes(24).toString("hex");
   if(protect(protect(sample),true)!==sample)throw Error("Credential check failed");
   console.log("PASS Windows protection round trip");return;
 }
 if(!mode||mode==="--preview")return;
 if(process.platform!=="win32"||!process.env.LOCALAPPDATA||!process.stdin.isTTY)throw Error("Use an interactive Windows terminal.");
 const file=d=>path.join(folder,d.code+".dpapi");
 if(mode==="--show"){
   const d=rows.find(r=>r.code===process.argv[3]);
   if(!d||!fs.existsSync(file(d)))throw Error("No local credential for this code.");
   console.log(d.email,protect(fs.readFileSync(file(d),"utf8"),true));
   return;
 }
 if(mode!=="--apply")throw Error("Use --preview, --apply or --show CODE");
 const key=await hidden("Rotated server secret: ");
 if(!key.startsWith("sb_secret_"))throw Error("Expected a server secret.");
 const {auth:{admin}}=createClient("https://"+target+".supabase.co",key,{auth:{persistSession:false,autoRefreshToken:false}});
 const existing=new Set();
 for(let page=1;;page++){
   const {data,error}=await admin.listUsers({page,perPage:100});
   if(error)throw Error("Could not read Auth users. No changes made.");
   for(const u of data.users)existing.add(u.email?.toLowerCase());
   if(!data.nextPage)break;
 }
 fs.mkdirSync(folder,{recursive:true});
 let added=0;
 for(const d of rows){
   if(existing.has(d.email))continue;
   const filename=file(d);
   if(!fs.existsSync(filename))fs.writeFileSync(filename,protect("Bb9!"+crypto.randomBytes(24).toString("base64url")),{flag:"wx"});
   const password=protect(fs.readFileSync(filename,"utf8"),true);
   const {error}=await admin.createUser({email:d.email,password,email_confirm:true,
     app_metadata:{busbox_setup_depot:d.code,busbox_batch:"depot-v1"}});
   if(error)throw Error(d.code+" stopped: "+(error.code||error.status)+". Retry after resolving. Existing accounts stay unchanged.");
   console.log(++added,d.code,"created");
 }
 console.log(added,"created. Run sql/15-depot-batch.sql to register pending operators.");
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
