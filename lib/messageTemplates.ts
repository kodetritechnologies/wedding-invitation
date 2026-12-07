export interface MessageTemplate {
  id: string;
  label: string;
  category: "invite" | "reminder" | "custom";
  body: string;
}

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: "wedding_invite",
    label: "Wedding Invitation",
    category: "invite",
    body: "Namaste {guestName} ji! 🙏\nAapko {coupleNames} ki shaadi ({weddingDate}) me sah-parivaar aane ka sneh-bhara nimantran hai.\n\nApna digital card yahan dekhein:\n{inviteLink}",
  },
  {
    id: "wedding_reminder",
    label: "Wedding Reminder",
    category: "reminder",
    body: "Namaste {guestName} ji! ✨\n{coupleNames} ki shaadi ({weddingDate}) me aapka intezaar rahega. Kripya apna RSVP confirm karein:\n{inviteLink}",
  },
  {
    id: "wedding_tomorrow",
    label: "Wedding Tomorrow",
    category: "reminder",
    body: "Namaste {guestName} ji! 🎉\nKal {coupleNames} ki shaadi hai! Venue: {venue}.\nTiming aur location ke liye card dekhein:\n{inviteLink}",
  },
  {
    id: "haldi_reminder",
    label: "Haldi Reminder",
    category: "reminder",
    body: "Namaste {guestName} ji! 🌼\n{coupleNames} ke Haldi samaroh me aapki upasthiti hamare liye khas hogi.\nDetails & Location:\n{inviteLink}",
  },
  {
    id: "sangeet_reminder",
    label: "Sangeet Reminder",
    category: "reminder",
    body: "Namaste {guestName} ji! 🎶\nSangeet ki shaam me aapka swagat hai! Taiyaar ho jaiye {coupleNames} ke sang jhoomne ke liye.\nDetails:\n{inviteLink}",
  },
  {
    id: "reception_reminder",
    label: "Reception Reminder",
    category: "reminder",
    body: "Namaste {guestName} ji! 💐\n{coupleNames} ke Reception me aapka sneh-bhara swagat hai. Venue: {venue}.\nCard Link:\n{inviteLink}",
  },
  {
    id: "thank_you",
    label: "Thank You Message",
    category: "custom",
    body: "Namaste {guestName} ji! ❤️\n{coupleNames} ki shaadi me aakar humein aashirwad dene ke liye aapka dil se dhanyavaad!",
  },
  {
    id: "custom",
    label: "Custom / Special Message",
    category: "custom",
    body: "Namaste {guestName} ji,\n\n{inviteLink}",
  },
];

export interface MessageVariables {
  guestName?: string;
  coupleNames?: string;
  weddingDate?: string;
  functionName?: string;
  venue?: string;
  inviteLink?: string;
}

export function interpolateMessage(
  template: string,
  vars: MessageVariables
): string {
  return template
    .replace(/\{guestName\}/g, vars.guestName || "Guest")
    .replace(/\{coupleNames\}/g, vars.coupleNames || "Bride & Groom")
    .replace(/\{weddingDate\}/g, vars.weddingDate || "Soon")
    .replace(/\{functionName\}/g, vars.functionName || "Wedding")
    .replace(/\{venue\}/g, vars.venue || "Venue")
    .replace(/\{inviteLink\}/g, vars.inviteLink || "");
}

