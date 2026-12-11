export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-display font-bold text-ink">Shopora</span> — everyday shopping with cash on delivery across India.
        </p>
        <p>© {new Date().getFullYear()} Haat Retail</p>
      </div>
    </footer>
  );
}
