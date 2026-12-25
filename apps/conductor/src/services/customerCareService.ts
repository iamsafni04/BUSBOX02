// Supplies the Customer Care prototype conversation and hotline from the BusBox design.
export interface CustomerCareMessage {
  id: number;
  sender: "support" | "conductor";
  text: string;
}

export const demoConversation: CustomerCareMessage[] = [
  { id: 1, sender: "support", text: "Hello! How can we help you today?" },
  { id: 2, sender: "conductor", text: "I need help with a delivery." },
  { id: 3, sender: "support", text: "Please share your parcel reference or trip ID." },
];

export const supportHotline = {
  display: "+94 11 234 5678",
  href: "tel:+94112345678",
};

/** Appends a demo message locally and explains the preview once in the conversation. */
export function appendDemoMessage(messages: CustomerCareMessage[], text: string): CustomerCareMessage[] {
  const message: CustomerCareMessage = { id: messages.length + 1, sender: "conductor", text };
  const next = [...messages, message];

  if (messages.length === demoConversation.length) {
    next.push({
      id: message.id + 1,
      sender: "support",
      text: "Message added to this conversation. Live support is unavailable here.",
    });
  }
  return next;
}
