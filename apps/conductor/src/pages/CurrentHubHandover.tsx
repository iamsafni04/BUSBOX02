// Show the signed-in conductor's latest hub handover, including empty and retry states.
import { useEffect, useState } from "react";
import { Button } from "@busbox/ui";
import type { ConductorSession } from "../services/conductorAuth";
import { loadHubHandover } from "../services/hubHandoverService";
import { HubHandoverPage } from "./HubHandoverPage";

/** Refresh after hub staff confirm a transfer without submitting any changes. */
export function CurrentHubHandover({ session, direction }: { session: ConductorSession; direction: "receive" | "dispatch" }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadHubHandover>> | "loading" | "error">("loading");

  // Ignore obsolete responses when the user leaves this page or signs out.
  useEffect(() => {
    const controller = new AbortController();
    loadHubHandover(session, controller.signal, direction).then(
      data => { if (!controller.signal.aborted) setResult(data); },
      () => { if (!controller.signal.aborted) setResult("error"); },
    );
    return () => controller.abort();
  }, [session, revision, direction]);

  if (result === "loading") return <p role="status">Loading hub handover…</p>;
  return (
    <>
      <div className="trip-card trip-card-heading">
        {result === "error" ? <p role="alert">Could not load the hub handover. Check your connection and trip access.</p>
          : <p role="status">{result ? "Refresh after hub staff confirm a transfer." : "No hub handover assigned to you."}</p>}
        <Button variant="outline" onClick={() => { setResult("loading"); setRevision(value => value + 1); }}>
          {result === "error" ? "Retry" : "Refresh"}
        </Button>
      </div>
      {result && result !== "error" && <HubHandoverPage direction={direction} {...result} />}
    </>
  );
}
