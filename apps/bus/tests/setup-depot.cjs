// Trusted terminal only. Create a new Auth user and never modify an existing identity.
const {createClient}=require("@supabase/supabase-js");
const directory=require("../src/services/depotLogins.json");
// Disable terminal echo for both prompts. Do not accept secrets as command arguments.
function hidden(label){
 const input=process.stdin;
 if(!input.isTTY)throw Error("Open an interactive terminal.");
 return new Promise((resolve,reject)=>{
   let value="";
   process.stdout.write(label);
   input.setRawMode(true);input.resume();input.setEncoding("utf8");
   function read(chunk){
     for(const char of chunk){
       if(["\r","\n","\x03"].includes(char)){
         input.off("data",read);input.setRawMode(false);input.pause();process.stdout.write("\n");
         if(char==="\x03")reject(Error("Cancelled"));else resolve(value);
         return;
       }
       if(char==="\b"||char==="\x7f")value=value.slice(0,-1);
       else if(char>=" ")value+=char;
     }
   }
   input.on("data",read);
 });
}
async function setup(){
 const depot=directory.find(d=>d.code===process.argv[2]);
 if(!depot||depot.code!=="BT"||depot.email!=="batticaloa@busbox.lk")throw Error("Pilot supports BT only.");
 console.log("BusBox project bocmvxbytzdolamghxug",depot.email);
 if(process.argv[3]!=="--apply")return console.log("Preview only. No account created.");
 const key=await hidden("Rotated server secret: ");
 const password=await hidden("Unique operator password (12+ characters): ");
 if(password!==await hidden("Repeat password: "))throw Error("Passwords differ.");
 if(!depot||!key?.startsWith("sb_secret_")||!(password?.length>=12))throw Error("Check depot and server credentials.");
 const client=createClient("https://bocmvxbytzdolamghxug.supabase.co",key,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data,error}=await client.auth.admin.createUser({email:depot.email,password,email_confirm:true,app_metadata:{busbox_setup_depot:depot.code}});
 if(error)throw Error(error.code||"Auth rejected creation. Check existing accounts.");
 console.log("Created",depot.email,"UID",data.user.id,". Run 14-link-bt.sql for BT. No role or approval granted here.");
}
module.exports={hidden};
if(require.main===module)setup().catch(e=>{console.error(e.message);process.exitCode=1});
