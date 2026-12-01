import { Link } from 'react-router-dom';
import { formatPrice, formatPriceLabel } from '../lib/format';
import {
  buildComboAdminContactUrl,
  hapticLight,
  openTelegramLink,
} from '../lib/telegram';
import type { Combo, Movie } from '../lib/types';

interface ComboCardProps {
  combo: Combo;
  movies: Movie[];
  adminUsername?: string;
  botUsername?: string;
}

/** Thẻ combo mua chung: 2 poster cạnh nhau, giá combo + tiền tiết kiệm so với mua lẻ. */
export default function ComboCard({
  combo,
  movies,
  adminUsername,
  botUsername,
}: ComboCardProps) {
  const included = combo.movie_slugs
    .map((slug) => movies.find((m) => m.slug === slug))
    .filter((m): m is Movie => m !== undefined);

  // Tổng giá lẻ của các phim trong combo (chỉ tính phim trả phí có giá).
  const retailTotal = included.reduce(
    (sum, m) =>
      sum +
      (m.access_type === 'paid' && m.display_price_vnd
        ? m.display_price_vnd
        : 0),
    0,
  );
  const savings = retailTotal - combo.display_price_vnd;

  const handleContact = () => {
    hapticLight();
    if (adminUsername) {
      openTelegramLink(buildComboAdminContactUrl(adminUsername, combo));
    } else if (botUsername) {
      openTelegramLink(`https://t.me/${botUsername}?start=combo_${combo.id}`);
    }
  };

  return (
    <article
      className="overflow-hidden rounded-xl bg-slate-800/60 ring-1 ring-white/10"
      aria-label={`Combo ${combo.title_vi} — ${formatPriceLabel({
        access_type: 'paid',
        display_price_vnd: combo.display_price_vnd,
        price_note: combo.price_note ?? '/combo',
        seasons: 1,
      })}`}
    >
      <div className="flex gap-3 p-3">
        <div className="flex shrink-0 -space-x-3">
          {included.map((m) => (
            <Link
              key={m.id}
              to={`/movie/${m.slug}`}
              onClick={hapticLight}
              className="block w-20 overflow-hidden rounded-lg ring-1 ring-white/20 sm:w-24"
              aria-label={m.title_vi}
            >
              <img
                src={m.poster_url}
                alt={`Poster phim ${m.title_vi}`}
                loading="lazy"
                className="aspect-[2/3] h-full w-full object-cover"
              />
            </Link>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-bold text-white">
            COMBO
          </span>
          <h3 className="mt-1.5 text-sm font-semibold leading-snug text-white">
            {combo.title_vi}
          </h3>
          <ul className="mt-1 space-y-0.5">
            {included.map((m) => (
              <li key={m.id} className="truncate text-xs text-slate-300">
                <Link
                  to={`/movie/${m.slug}`}
                  onClick={hapticLight}
                  className="text-violet-300 hover:text-violet-200"
                >
                  {m.title_vi}
                </Link>
                <span className="text-slate-400">
                  {' '}
                  · {formatPriceLabel(m)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-sm font-bold text-white">
            {formatPriceLabel({
              access_type: 'paid',
              display_price_vnd: combo.display_price_vnd,
              price_note: combo.price_note ?? '/combo',
              seasons: 1,
            })}
            {savings > 0 && (
              <span className="ml-2 text-xs font-medium text-slate-400">
                <s>{formatPrice(retailTotal)}</s> · Tiết kiệm{' '}
                {formatPrice(savings)}
              </span>
            )}
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 px-3 py-2.5">
        <button
          type="button"
          onClick={handleContact}
          className="w-full rounded-lg bg-violet-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-violet-500"
        >
          💬 Liên hệ admin để mua combo
        </button>
      </div>
    </article>
  );
}
