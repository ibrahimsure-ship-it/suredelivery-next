export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-primary text-slate-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs md:flex-row md:items-center md:justify-between md:px-6">
        <p className="text-slate-100/80">
          © {new Date().getFullYear()} SureDelivery. All rights reserved.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-slate-100/80">
            Need help? WhatsApp us on{" "}
            <span className="font-semibold">+254 740 644 484</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

