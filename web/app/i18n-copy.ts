// Landing page copy in Turkish and English. Turkish is the default (docs/PRODUCT.md:
// "English brand, Turkish UI and slogans"); English is for visitors whose browser asks for it,
// or anyone who picks it with the TR/EN switch (saved in the `lang` cookie).

export type Lang = "tr" | "en";
export const LANG_COOKIE = "lang";

export type WaitlistError = "invalid_request" | "invalid_email" | "consent_required" | "not_open" | "server_error" | "offline";

export const copy = {
  tr: {
    slogan: "Fiyat düşerse, farkı cebine.",
    lead: "Aldıktan sonra fiyatı mı düştü? Farkı otomatik olarak geri al.",
    appLink: "Devnet uygulamasını aç →",
    switchLabel: "Dil",
    waitlist: {
      emailLabel: "E-posta adresi",
      placeholder: "sen@ornek.com",
      join: "Bekleme listesine katıl",
      joining: "Ekleniyor…",
      consent: "E-postanı yalnızca CashDiff açıldığında haber vermek için kullanırız. İstediğin zaman silmemizi isteyebilirsin.",
      done: "Listedesin. CashDiff açıldığında sana e-posta göndereceğiz.",
      errors: {
        invalid_request: "Geçersiz istek.",
        invalid_email: "Lütfen geçerli bir e-posta adresi gir.",
        consent_required: "Devam etmek için kutuyu işaretle.",
        not_open: "Bekleme listesi henüz açık değil. Lütfen biraz sonra tekrar dene.",
        server_error: "Bir şeyler ters gitti. Lütfen tekrar dene.",
        offline: "Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.",
      } satisfies Record<WaitlistError, string>,
    },
  },
  en: {
    slogan: "Price dropped? Get the diff.",
    lead: "Price dropped after you bought it? Get the difference back, automatically.",
    appLink: "Open the devnet app →",
    switchLabel: "Language",
    waitlist: {
      emailLabel: "Email address",
      placeholder: "you@example.com",
      join: "Join the waitlist",
      joining: "Joining…",
      consent: "We only use your email to tell you when CashDiff launches. You can ask us to delete it anytime.",
      done: "You're on the list. We'll email you when CashDiff opens.",
      errors: {
        invalid_request: "Invalid request.",
        invalid_email: "Please enter a valid email address.",
        consent_required: "Please tick the box to continue.",
        not_open: "The waitlist isn't open yet. Please try again soon.",
        server_error: "Something went wrong. Please try again.",
        offline: "Couldn't reach the server. Check your connection and try again.",
      } satisfies Record<WaitlistError, string>,
    },
  },
} as const;

export type Copy = (typeof copy)[Lang];
