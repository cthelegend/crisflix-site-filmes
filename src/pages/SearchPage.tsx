import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import MovieCard from "@/components/MovieCard";
import SiteFooter from "@/components/SiteFooter";
import { searchMulti } from "@/lib/tmdb";
import { setPageTitle } from "@/lib/pageTitle";

const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const trimmed = query.trim();
  useEffect(() => {
    setPageTitle(trimmed ? `Busca: ${trimmed}` : "Buscar");
  }, [trimmed]);

  const { data: results = [], isPending, isError, refetch } = useQuery({
    queryKey: ["tmdb-search", trimmed],
    queryFn: async () => {
      const data = await searchMulti(trimmed);
      return data.results.filter((result) => result.media_type !== "person" && result.poster_path);
    },
    enabled: Boolean(trimmed),
    staleTime: 60_000,
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="pt-24 px-4 md:px-12 pb-16">
        <h1 className="mb-4 break-words text-lg font-bold text-foreground md:mb-6 md:text-2xl">
          Resultados para: <span className="text-muted-foreground">{query}</span>
        </h1>
        {!trimmed ? (
          <p className="text-muted-foreground">Digite um título na busca para pesquisar no catálogo.</p>
        ) : isPending ? (
          <p className="text-muted-foreground">Buscando...</p>
        ) : isError ? (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-sm text-white/75">
            <p>Não foi possível concluir a busca agora.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 min-h-11 rounded-full border border-white/20 px-4 text-xs font-semibold hover:bg-white/10"
            >
              Tentar novamente
            </button>
          </div>
        ) : results.length === 0 ? (
          <p className="text-muted-foreground">Nenhum resultado encontrado.</p>
        ) : (
          <div className="media-grid animate-fade-in grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-x-2.5 gap-y-4 md:gap-4">
            {results.map((item) => (
              <MovieCard key={`${item.media_type || "media"}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
};

export default SearchPage;
