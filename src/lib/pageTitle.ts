const BASE_TITLE = "FOICE & FILME";
const DEFAULT_TITLE = `${BASE_TITLE} — Todas as mídias para todo povo`;

/** Updates document.title consistently across SPA route changes. */
export function setPageTitle(pageTitle?: string | null) {
  if (typeof document === "undefined") return;
  const trimmed = pageTitle?.trim();
  document.title = trimmed ? `${trimmed} — ${BASE_TITLE}` : DEFAULT_TITLE;
}

const staticTitles: Record<string, string> = {
  "/": "",
  "/futebol": "Futebol ao vivo",
  "/biblioteca": "Biblioteca da Esquerda",
  "/my-list": "Minha lista",
  "/auth": "Entrar ou criar conta",
  "/profile": "Perfis",
  "/settings": "Configurações",
  "/donate": "Apoiar o projeto",
  "/quem-somos": "Quem somos?",
  "/termos": "Termos de Serviço",
  "/privacidade": "Privacidade e cookies",
  "/cris": "Painel editorial",
};

export function routeDefaultTitle(pathname: string) {
  return staticTitles[pathname] ?? "";
}
