
const API = "/.netlify/functions/odds";

const CURRENCIES = {
    NGN: { symbol: "₦", locale: "en-NG", name: "NGN" },
    USD: { symbol: "$", locale: "en-US", name: "USD" },
    GBP: { symbol: "£", locale: "en-GB", name: "GBP" },
    GHS: { symbol: "GH₵", locale: "en-GH", name: "GHS" },
    ZAR: { symbol: "R", locale: "en-ZA", name: "ZAR" },
    UGX: { symbol: "USh ", locale: "en-UG", name: "UGX" },
    BWP: { symbol: "P", locale: "en-BW", name: "BWP" },
    CFA: { symbol: "CFA ", locale: "fr-SN", name: "CFA" },
    ARS: { symbol: "$", locale: "es-AR", name: "ARS" },
    INR: { symbol: "₹", locale: "en-IN", name: "INR" }
};
