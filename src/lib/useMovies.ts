import { useEffect, useState } from 'react';
import { loadCatalog } from './api';
import type { Combo, Membership, Movie } from './types';

export interface UseMoviesResult {
  movies: Movie[];
  combos: Combo[];
  membership: Membership | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/** Tải danh mục phim + combo + gói member một lần, kèm trạng thái loading / error để UI xử lý. */
export function useMovies(): UseMoviesResult {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadCatalog()
      .then((catalog) => {
        if (!cancelled) {
          setMovies(catalog.movies);
          setCombos(catalog.combos);
          setMembership(catalog.membership);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không tải được danh mục phim. Vui lòng thử lại.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [nonce]);

  return {
    movies,
    combos,
    membership,
    loading,
    error,
    reload: () => setNonce((n) => n + 1),
  };
}
