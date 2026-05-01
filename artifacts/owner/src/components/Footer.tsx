export function Footer() {
  return (
    <footer className="border-t border-white/5 mt-20">
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
        <div>
          <div className="font-semibold mb-2 text-white">MovieBuilder</div>
          <p className="text-[#9BA3B7]">
            O'zbekistonda har kim uchun shaxsiy kinoteatr platformasi.
          </p>
        </div>
        <div>
          <div className="font-semibold mb-2 text-white">Aloqa</div>
          <ul className="space-y-1">
            <li>
              <a
                href="https://t.me/MovieBuilderSupport"
                target="_blank"
                rel="noreferrer noopener"
                className="text-[#9BA3B7] hover:text-[#1FB6E0]"
              >
                Yordam: @MovieBuilderSupport
              </a>
            </li>
            <li>
              <a
                href="https://t.me/MovieBuilderUz"
                target="_blank"
                rel="noreferrer noopener"
                className="text-[#9BA3B7] hover:text-[#1FB6E0]"
              >
                Hamjamiyat
              </a>
            </li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-2 text-white">Huquqiy</div>
          <ul className="space-y-1 text-[#9BA3B7]">
            <li>Foydalanish shartnomasi</li>
            <li>Maxfiylik siyosati</li>
            <li>HUMO 9860 1766 0919 4467</li>
          </ul>
        </div>
      </div>
      <div className="text-center text-xs text-[#5A6378] py-4 border-t border-white/5">
        © 2026 MovieBuilder · Toshkent
      </div>
    </footer>
  );
}
