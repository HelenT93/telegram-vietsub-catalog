import { normalizeSearchText } from './format';
import type { Combo, Membership, Movie, SortKey } from './types';

export type { Combo, Membership, Movie, SortKey };

/**
 * Data layer — Phase 2 dùng file JSON tĩnh tại public/data/movies.json.
 * Phase 3 sẽ đổi `loadMovies()` sang gọi Workers/D1 API (VITE_API_BASE_URL)
 * mà KHÔNG cần sửa component nào: hợp đồng trả về vẫn là Movie[].
 */

export interface MoviesPayload {
  movies: Movie[];
  combos?: Combo[];
  /** Các gói Member (mảng). Khóa `membership` đơn lẻ cũ vẫn được chấp nhận. */
  memberships?: Membership[];
  membership?: Membership;
}

/**
 * Poster trong dữ liệu lưu dạng đường dẫn tuyệt đối từ gốc
 * ("/posters/x.webp"). Khi app chạy dưới sub-path (GitHub Pages:
 * /telegram-vietsub-catalog/), phải gắn thêm BASE_URL — nếu không trình
 * duyệt tải từ gốc domain và 404. URL http(s) tuyệt đối giữ nguyên
 * (dùng khi poster host ở nơi khác).
 */
export function resolvePosterUrl(
  posterUrl: string,
  base: string = import.meta.env.BASE_URL as string,
): string {
  if (/^https?:\/\//i.test(posterUrl)) return posterUrl;
  const clean = posterUrl.replace(/^\//, '');
  return `${base}${clean}`;
}

function isMovie(value: unknown): value is Movie {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === 'string' &&
    typeof m.slug === 'string' &&
    typeof m.title_vi === 'string' &&
    typeof m.poster_url === 'string' &&
    Array.isArray(m.genre) &&
    typeof m.episode_total === 'number' &&
    typeof m.episode_released === 'number' &&
    typeof m.status === 'string' &&
    typeof m.access_type === 'string' &&
    typeof m.updated_at === 'string'
  );
}

function isCombo(value: unknown): value is Combo {
  if (typeof value !== 'object' || value === null) return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    typeof c.slug === 'string' &&
    typeof c.title_vi === 'string' &&
    typeof c.synopsis === 'string' &&
    Array.isArray(c.movie_slugs) &&
    c.movie_slugs.every((s) => typeof s === 'string') &&
    typeof c.display_price_vnd === 'number' &&
    typeof c.updated_at === 'string'
  );
}

function isMembership(value: unknown): value is Membership {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === 'string' &&
    typeof m.name === 'string' &&
    typeof m.price_monthly_vnd === 'number' &&
    Array.isArray(m.movie_slugs) &&
    m.movie_slugs.every((s) => typeof s === 'string') &&
    typeof m.retail_total_vnd === 'number' &&
    typeof m.bot_deep_link === 'string' &&
    typeof m.updated_at === 'string'
  );
}

export interface Catalog {
  movies: Movie[];
  combos: Combo[];
  /** Các gói Member (Không 18+, 18+, Chung); rỗng khi file JSON chưa có mục memberships. */
  memberships: Membership[];
}

/** Tải 1 lần cả phim + combo từ cùng 1 file JSON (hoặc API sau này). */
export async function loadCatalog(): Promise<Catalog> {
  const base = import.meta.env.VITE_API_BASE_URL as string | undefined;
  const url = base
    ? `${base.replace(/\/$/, '')}/api/movies`
    : `${import.meta.env.BASE_URL}data/movies.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Không tải được danh mục phim (HTTP ${res.status})`);
  }
  const data: unknown = await res.json();
  const list: unknown = Array.isArray(data)
    ? data
    : (data as MoviesPayload | null)?.movies;
  if (!Array.isArray(list)) {
    throw new Error('Dữ liệu phim không đúng định dạng');
  }
  const movies = list.filter(isMovie);
  if (movies.length === 0 && list.length > 0) {
    throw new Error('Dữ liệu phim không đúng định dạng');
  }
  const rawCombos: unknown = Array.isArray(data)
    ? []
    : ((data as MoviesPayload | null)?.combos ?? []);
  const combos = Array.isArray(rawCombos) ? rawCombos.filter(isCombo) : [];
  const rawMemberships: unknown = Array.isArray(data)
    ? undefined
    : (data as MoviesPayload | null)?.memberships;
  const rawLegacyMembership: unknown = Array.isArray(data)
    ? undefined
    : (data as MoviesPayload | null)?.membership;
  const memberships: Membership[] = Array.isArray(rawMemberships)
    ? rawMemberships.filter(isMembership)
    : isMembership(rawLegacyMembership)
      ? [rawLegacyMembership]
      : [];
  return {
    movies: movies.map((m) => ({
      ...m,
      poster_url: resolvePosterUrl(m.poster_url),
    })),
    combos,
    memberships,
  };
}

export async function loadMovies(): Promise<Movie[]> {
  return (await loadCatalog()).movies;
}

export async function loadCombos(): Promise<Combo[]> {
  return (await loadCatalog()).combos;
}

export function getMovieBySlug(movies: Movie[], slug: string): Movie | undefined {
  return movies.find((m) => m.slug === slug);
}

/** Tìm theo tên Việt, tên gốc, thể loại — không phân biệt hoa/thường và dấu. */
export function searchMovies(movies: Movie[], query: string): Movie[] {
  const q = normalizeSearchText(query);
  if (!q) return movies;
  return movies.filter((m) => {
    const haystack = normalizeSearchText(
      [m.title_vi, m.title_original, ...m.genre].join(' '),
    );
    return q.split(/\s+/).every((word) => haystack.includes(word));
  });
}

/** Lọc theo thể loại. 'all' = tất cả. */
export function filterByGenre(movies: Movie[], genre: string): Movie[] {
  if (!genre || genre === 'all') return movies;
  return movies.filter((m) => m.genre.includes(genre));
}

/** Sắp xếp: mới nhất (updated_at desc), tên A–Z, nhiều tập nhất. */
export function sortMovies(movies: Movie[], sort: SortKey): Movie[] {
  const copy = [...movies];
  switch (sort) {
    case 'title':
      return copy.sort((a, b) => a.title_vi.localeCompare(b.title_vi, 'vi'));
    case 'episodes':
      return copy.sort((a, b) => b.episode_total - a.episode_total);
    case 'updated':
    default:
      return copy.sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      );
  }
}

/** Tất cả thể loại có trong danh mục, sắp xếp A–Z. */
export function getGenres(movies: Movie[]): string[] {
  return [...new Set(movies.flatMap((m) => m.genre))].sort((a, b) =>
    a.localeCompare(b, 'vi'),
  );
}

export function getFeatured(movies: Movie[]): Movie[] {
  return movies.filter((m) => m.is_featured);
}

export function getFreeMovies(movies: Movie[]): Movie[] {
  return movies.filter((m) => m.access_type === 'free');
}

/** Phim đang Vietsub = phim có status 'subtitling'. Không suy từ số tập
 * (số liệu tập trong dữ liệu đã cũ — vd phim hoàn thành vẫn ghi 19/120). */
export function getSubtitlingMovies(movies: Movie[]): Movie[] {
  return movies.filter((m) => m.status === 'subtitling');
}

/** Phim 18+ / 21+ = phim gắn cờ is_adult (badge 18+ mặc định, 21+ khi có age_rating). */
export function getAdultMovies(movies: Movie[]): Movie[] {
  return movies.filter((m) => m.is_adult);
}

/** Phim có nằm trong gói Member nào không (so theo slug). */
export function isInMembership(
  slug: string,
  memberships: Membership[],
): boolean {
  return memberships.some((pkg) => pkg.movie_slugs.includes(slug));
}

/** Các gói Member chứa phim này (một phim có thể nằm trong nhiều gói). */
export function getMembershipsForMovie(
  slug: string,
  memberships: Membership[],
): Membership[] {
  return memberships.filter((pkg) => pkg.movie_slugs.includes(slug));
}

/** Các phim trong gói Member, giữ đúng thứ tự slug trong dữ liệu gói. */
export function getMembershipMovies(
  movies: Movie[],
  membership: Membership | null,
): Movie[] {
  if (!membership) return [];
  const bySlug = new Map(movies.map((m) => [m.slug, m]));
  return membership.movie_slugs
    .map((slug) => bySlug.get(slug))
    .filter((m): m is Movie => m !== undefined);
}
