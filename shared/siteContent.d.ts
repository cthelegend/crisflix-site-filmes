export const defaultSiteContent: {
  version: 1;
  highlights: { id: string; tmdbId: number; type: "movie" | "tv"; title: string; enabled: boolean; subtitle: string }[];
  notices: { id: string; title: string; message: string; href: string; enabled: boolean; start: string; end: string }[];
  themes: { id: string; name: string; accent: string; background: string; enabled: boolean; start: string; end: string }[];
  collections: { id: string; title: string; enabled: boolean; items: { id: string; tmdbId: number; type: "movie" | "tv"; title: string }[] }[];
  library: {
    custom: boolean;
    booksEnabled: boolean;
    films: { id: string; title: string; href: string; author?: string; year?: string | number; description?: string; image?: string }[];
    books: { id: string; title: string; href: string; author?: string; year?: string | number; description?: string; image?: string }[];
  };
  appearance: { slogan: string; footerNote: string; showDefaultRows: boolean; heroSeconds: number; patternOpacity: number };
};

export function validateSiteContent(value: unknown): typeof defaultSiteContent;
