const WHATSAPP_NUMBER = "254740644484";

export function WhatsAppButton() {
  const url = `https://wa.me/${WHATSAPP_NUMBER}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label="Chat with SureDelivery on WhatsApp"
    >
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-lg">
        💬
      </span>
      <span>WhatsApp Us</span>
    </a>
  );
}

