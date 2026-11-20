import Mark from "./Mark";

/** Giriş ve kayıt ekranlarının sağ sütunu: markanın vaadi ve ağda neler yapılabildiği (brand.md §2). */
export default function AuthAside() {
  return (
    <aside className="flex flex-col justify-between rounded-card bg-accent-soft p-8 text-accent-ink max-lg:hidden lg:min-h-[520px]">
      <div>
        <Mark size={48} />
        <p className="mt-8 max-w-[18ch] text-[32px] font-bold leading-[1.15] tracking-[-0.02em]">
          Beyazıt&apos;tan çıkan her yol burada kesişir.
        </p>
      </div>
      <dl className="mt-10 grid gap-5">
        <div>
          <dt className="font-semibold">Mezun dizini</dt>
          <dd className="mt-0.5 text-[15px]">Bölüme, mezuniyet yılına ve şirkete göre İÜ mezunlarını bul.</dd>
        </div>
        <div>
          <dt className="font-semibold">Mentorluk</dt>
          <dd className="mt-0.5 text-[15px]">Senden önce bu yoldan geçen birinden yol haritası iste.</dd>
        </div>
        <div>
          <dt className="font-semibold">İlanlar ve etkinlikler</dt>
          <dd className="mt-0.5 text-[15px]">Mezunların paylaştığı ilanlara başvur, buluşmalara katıl.</dd>
        </div>
      </dl>
    </aside>
  );
}
