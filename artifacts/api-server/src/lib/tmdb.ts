const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";

function getToken(): string | null {
  return process.env.TMDB_READ_ACCESS_TOKEN ?? null;
}

async function tmdb<T>(path: string, qs: Record<string, string> = {}): Promise<T | null> {
  const token = getToken();
  if (!token) return null;
  const url = new URL(TMDB_BASE + path);
  url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(qs)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

function posterUrl(p: string | null | undefined): string | null {
  return p ? IMG_BASE + p : null;
}

function backdropUrl(p: string | null | undefined): string | null {
  return p ? BACKDROP_BASE + p : null;
}

export interface TmdbSearchItem {
  tmdbId: number;
  kind: "movie" | "tv";
  title: string;
  year: number | null;
  posterUrl: string | null;
  rating: number | null;
  overview: string | null;
}

export async function searchTmdb(q: string, kind: "movie" | "tv" = "movie"): Promise<TmdbSearchItem[]> {
  const data = await tmdb<{ results: any[] }>(`/search/${kind}`, { query: q });
  if (!data?.results) return [];
  return data.results.slice(0, 20).map((r) => {
    const dateField: string = kind === "movie" ? r.release_date : r.first_air_date;
    const titleField: string = kind === "movie" ? r.title : r.name;
    return {
      tmdbId: r.id,
      kind,
      title: titleField ?? "Untitled",
      year: dateField ? Number(dateField.slice(0, 4)) : null,
      posterUrl: posterUrl(r.poster_path),
      rating: typeof r.vote_average === "number" ? r.vote_average : null,
      overview: r.overview ?? null,
    };
  });
}

export interface TmdbMovieDetail {
  tmdbId: number;
  title: string;
  overview: string | null;
  year: number | null;
  country: string | null;
  language: string | null;
  durationMin: number | null;
  genres: string[];
  rating: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  trailerUrl: string | null;
}

export async function getMovieDetails(tmdbId: number): Promise<TmdbMovieDetail | null> {
  const data = await tmdb<any>(`/movie/${tmdbId}`, { append_to_response: "videos" });
  if (!data) return null;
  const trailer = data.videos?.results?.find(
    (v: any) => v.site === "YouTube" && v.type === "Trailer",
  );
  return {
    tmdbId: data.id,
    title: data.title,
    overview: data.overview ?? null,
    year: data.release_date ? Number(data.release_date.slice(0, 4)) : null,
    country: data.production_countries?.[0]?.iso_3166_1 ?? null,
    language: data.original_language ?? null,
    durationMin: data.runtime ?? null,
    genres: (data.genres ?? []).map((g: any) => g.name),
    rating: typeof data.vote_average === "number" ? data.vote_average : null,
    posterUrl: posterUrl(data.poster_path),
    backdropUrl: backdropUrl(data.backdrop_path),
    trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
  };
}

export interface TmdbTvDetail {
  tmdbId: number;
  title: string;
  overview: string | null;
  year: number | null;
  country: string | null;
  language: string | null;
  genres: string[];
  rating: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  seasonsCount: number | null;
  isCompleted: boolean | null;
}

export async function getTvDetails(tmdbId: number): Promise<TmdbTvDetail | null> {
  const data = await tmdb<any>(`/tv/${tmdbId}`);
  if (!data) return null;
  return {
    tmdbId: data.id,
    title: data.name,
    overview: data.overview ?? null,
    year: data.first_air_date ? Number(data.first_air_date.slice(0, 4)) : null,
    country: data.origin_country?.[0] ?? null,
    language: data.original_language ?? null,
    genres: (data.genres ?? []).map((g: any) => g.name),
    rating: typeof data.vote_average === "number" ? data.vote_average : null,
    posterUrl: posterUrl(data.poster_path),
    backdropUrl: backdropUrl(data.backdrop_path),
    seasonsCount: data.number_of_seasons ?? null,
    isCompleted: data.status === "Ended" || data.in_production === false,
  };
}

export function tmdbConfigured(): boolean {
  return !!getToken();
}
