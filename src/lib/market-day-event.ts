/**
 * Physical Quonnect Market Day event details.
 *
 * Placeholder values are used until the event team supplies the final stall fee,
 * merchant number and WhatsApp contact. Update this file to change everything
 * shown on the stall registration page.
 */
const TBC = "To be confirmed";

export const MARKET_DAY_EVENT = {
  name: "Kampala Christmas Market Day",
  shortName: "Christmas Market Day",
  dates: "4–5 December",
  time: "8:00 AM – 6:00 PM",
  venue: "Lugogo Grounds, Kampala",
  stallFee: TBC,
  merchantName: TBC,
  momoNumber: TBC,
  whatsappNumber: TBC,
  paymentReferenceHint: "Your full name + business name",
  tbc: TBC,
  registrationPath: "/market-day/register",
} as const;

export const MARKET_DAY_REGISTRATION_STEPS = [
  {
    n: "01",
    title: "Check your details",
    body: "Have your full name, business or stall name and the phone number you will use on the day ready.",
  },
  {
    n: "02",
    title: "Pay the stall fee",
    body: `Send the stall fee to the merchant number below, using "${MARKET_DAY_EVENT.paymentReferenceHint}" as the payment reference.`,
  },
  {
    n: "03",
    title: "Send your payment proof",
    body: "WhatsApp the payment message or transaction ID to the event team so we can verify your payment.",
  },
  {
    n: "04",
    title: "Receive your stall link",
    body: "Once verified, we send you a registration link. Open it, choose your stall, and your place at the physical event is secured.",
  },
] as const;
