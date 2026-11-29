/** Public site details used for SEO, social previews, robots and the sitemap. */
export const SITE = {
  name: "InterviewAI",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://ai-interview-simulator-eta-seven.vercel.app").replace(/\/$/, ""),
  tagline: "AI mock interviews with instant feedback",
  description: "Practise job interviews with an AI interviewer. Voice or text, instant scores on clarity, depth and relevance. 3 free AI interviews, then from ₹9.",
  accent: "#22d3ee",
  accent2: "#e879f9",
  background: "#05060f",
  routes: ["/", "/interview", "/dashboard", "/pricing"],
};

/** Legal and contact pages, hosted on Bhargav's site and shared by all his apps. */
export const LEGAL_LINKS = [
  { label: "Privacy", href: "https://bhargavkjani.github.io/BhargavKJani/privacy.html" },
  { label: "Terms", href: "https://bhargavkjani.github.io/BhargavKJani/terms.html" },
  { label: "Refunds", href: "https://bhargavkjani.github.io/BhargavKJani/refund.html" },
  { label: "Contact", href: "https://bhargavkjani.github.io/BhargavKJani/contact.html" },
];
