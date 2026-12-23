// In-memory mock backend service for BusBox Hub Management.
// Later, replace the body of each function with Supabase queries.

export interface HubUser {
  id: string;
  name: string;
  email: string;
  hubCode: string;
  hubName: string;
}

export interface ParcelRecord {
  id: string;
  sender: string;
  receiver: string;
  origin: string;
  destination: string;
  bus: string;
  handoverStatus: string;
  parcelStatus: string;
  timestamp: string;
}

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

const receivedCustomerStore: ParcelRecord[] = [
  { id: "BBX-90421", sender: "Kasun Perera", receiver: "Amal Fernando", origin: "CMB-01", destination: "KDY-01", bus: "CP-3310", handoverStatus: "Drop-off Verified", parcelStatus: "Ready", timestamp: "16 Dec 2026, 09:15" },
  { id: "BBX-90420", sender: "Nimali Silva", receiver: "Sahan Jayawardena", origin: "CMB-01", destination: "GAL-01", bus: "SP-5621", handoverStatus: "Drop-off Verified", parcelStatus: "Pending Check", timestamp: "16 Dec 2026, 08:50" },
];

const receivedConductorHubStore: ParcelRecord[] = [
  { id: "BBX-90419", sender: "Imal Kumara", receiver: "Ruwani Tennakoon", origin: "Kurunegala", destination: "Matara", bus: "NB-4412", handoverStatus: "Confirmed", parcelStatus: "Pending Check", timestamp: "15 Dec 2026, 15:25" },
  { id: "BBX-90417", sender: "Dilan Rathnayake", receiver: "Sachi Madushani", origin: "Kandy", destination: "Negombo", bus: "NB-3826", handoverStatus: "Confirmed", parcelStatus: "Ready", timestamp: "15 Dec 2026, 15:12" },
  { id: "BBX-90412", sender: "Mihini Abeyratne", receiver: "Kavindu Lokuge", origin: "Galle", destination: "Ratnapura", bus: "NC-5178", handoverStatus: "Confirmed", parcelStatus: "Held at Hub", timestamp: "15 Dec 2026, 14:38" },
];

const receivedConductorTransitStore: ParcelRecord[] = [
  { id: "BBX-90431", sender: "Tharindu Bandara", receiver: "Dilani Perera", origin: "Jaffna", destination: "CMB-01", bus: "WP-7731", handoverStatus: "In Transit (Conductor)", parcelStatus: "In Transit (Conductor)", timestamp: "16 Dec 2026, 10:05" },
  { id: "BBX-90430", sender: "Chamara Wijesinghe", receiver: "Nuwantha Silva", origin: "Galle", destination: "CMB-01", bus: "SP-8820", handoverStatus: "In Transit (Conductor)", parcelStatus: "In Transit (Conductor)", timestamp: "16 Dec 2026, 09:40" },
];

export const hubApi = {
  async login(email: string): Promise<HubUser> {
    await delay();
    return {
      id: "hub-op-01",
      name: "Amna",
      email: email || "amna@busbox.lk",
      hubCode: "CMB-01",
      hubName: "Colombo Central Hub",
    };
  },

  async getReceivedParcels(source: "customer" | "conductor", list: "hub" | "conductor" = "hub"): Promise<ParcelRecord[]> {
    await delay();
    if (source === "customer") return [...receivedCustomerStore];
    return list === "hub" ? [...receivedConductorHubStore] : [...receivedConductorTransitStore];
  },

  async findParcelById(parcelId: string): Promise<ParcelRecord | null> {
    await delay();
    const all = [...receivedCustomerStore, ...receivedConductorHubStore, ...receivedConductorTransitStore];
    return all.find((p) => p.id.toLowerCase() === parcelId.trim().toLowerCase()) ?? null;
  },

  async verifyReceiverOtp(parcelId: string, otp: string): Promise<{ success: boolean; message: string }> {
    await delay();
    if (otp.trim().length < 4) {
      return { success: false, message: "Invalid OTP. Please enter a valid code." };
    }
    return { success: true, message: `Parcel ${parcelId} verified and marked as Collected.` };
  },
};
