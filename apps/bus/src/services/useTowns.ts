// Load the postal directory only on pages that use town search.
import {useEffect,useState} from "react";
type Town = (typeof import("./towns.json"))[number];

// Avoid loading the large directory during sign-in and dispatch.
export function useTowns(enabled=true) {
  const [towns,setTowns]=useState<Town[]>([]);
  useEffect(()=>{
    if(enabled)void import("./towns.json").then(data=>setTowns(data.default));
  },[enabled]);
  return towns;
}
