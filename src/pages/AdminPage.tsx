import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, BookOpen, Check, ChevronRight, Film, Library, Loader2, LogOut, Megaphone, Palette, Plus, Save, Search, Settings2, ArrowRight, Trash2, Upload, Download, History } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { adminRequest, DEFAULT_SITE_CONTENT, parseSiteContent, type MediaReference, type Scheduled, type SiteContent } from "@/lib/siteContent";
import { getImageUrl, searchMulti, type Movie } from "@/lib/tmdb";
import { leftLibraryCatalog, type LibraryEntry } from "@/lib/leftLibrary";

const sections = [
  { id: "highlights", label: "Destaques", icon: Film }, { id: "notices", label: "Avisos", icon: Megaphone },
  { id: "themes", label: "Temas especiais", icon: Palette }, { id: "collections", label: "Categorias", icon: Library },
  { id: "library", label: "Biblioteca", icon: BookOpen }, { id: "appearance", label: "Personalização", icon: Settings2 },
  { id: "history", label: "Publicações", icon: History },
] as const;
type Section = typeof sections[number]["id"];
type State = { revision: number; draft: SiteContent; published: SiteContent; history: { at: string; content: SiteContent }[]; mode: string };
const notify = {
  success: (message: string) => toast.success(message, { position: "top-right" }),
  error: (message: string) => toast.error(message, { position: "top-right" }),
};
const uid = () => crypto.randomUUID();
const inputClass = "admin-input";
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="grid min-w-0 gap-2 text-xs font-medium text-white/65"><span>{label}</span>{children}</label>; }
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) { return <label className="flex min-h-11 cursor-pointer items-center gap-3 text-xs text-white/75"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} className="h-4 w-4 accent-red-600" />{label}</label>; }
function Card({ children }: { children: ReactNode }) { return <section className="admin-card">{children}</section>; }
function Order({ index, total, move, remove }: { index: number; total: number; move: (direction: number) => void; remove: () => void }) {
  return <div className="flex shrink-0 items-center gap-1"><button className="admin-icon" aria-label="Mover para cima" disabled={index === 0} onClick={() => move(-1)}><ArrowUp size={15} /></button><button className="admin-icon" aria-label="Mover para baixo" disabled={index === total - 1} onClick={() => move(1)}><ArrowDown size={15} /></button><button className="admin-icon text-red-300" aria-label="Remover item" onClick={remove}><Trash2 size={15} /></button></div>;
}
function Schedule({ value, onChange }: { value: Scheduled; onChange: (v: Partial<Scheduled>) => void }) {
  const toLocal = (date: string) => { if (!date) return ""; const d = new Date(date); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  return <div className="grid gap-3 sm:grid-cols-2"><Field label="Início (opcional, horário local)"><input type="datetime-local" className={inputClass} value={toLocal(value.start)} onChange={e => onChange({ start: e.target.value ? new Date(e.target.value).toISOString() : "" })} /></Field><Field label="Fim (opcional, horário local)"><input type="datetime-local" className={inputClass} value={toLocal(value.end)} onChange={e => onChange({ end: e.target.value ? new Date(e.target.value).toISOString() : "" })} /></Field></div>;
}
function MediaPicker({ onSelect }: { onSelect: (ref: MediaReference, movie: Movie) => void }) {
  const [query, setQuery] = useState(""), [items, setItems] = useState<Movie[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const latest = useRef(0);
  const search = async () => { const request = ++latest.current; setBusy(true); setError(""); try { const data = await searchMulti(query.trim()); if (request === latest.current) setItems(data.results.filter(i => i.media_type === "movie" || i.media_type === "tv")); } catch { setError("Não foi possível buscar. Confira a conexão ou tente novamente."); } finally { if (request === latest.current) setBusy(false); } };
  return <div className="rounded-2xl border border-white/10 bg-black/15 p-3"><div className="flex gap-2"><input aria-label="Buscar filme ou série" placeholder="Busque um filme ou uma série" className={inputClass} value={query} maxLength={150} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && query.trim()) { e.preventDefault(); void search(); } }} /><button className="admin-button" aria-label="Buscar no catálogo" disabled={busy || !query.trim()} onClick={() => void search()}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}</button></div>
    {error && <p role="alert" className="mt-2 text-xs text-red-300">{error}</p>}
    {items.length > 0 && <div className="mt-3 grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">{items.map(m => <button key={`${m.media_type}-${m.id}`} className="flex items-center gap-3 rounded-xl bg-white/[0.035] p-2 text-left hover:bg-white/10" onClick={() => { onSelect({ id: uid(), tmdbId: m.id, type: m.media_type as "movie" | "tv", title: m.title || m.name || "Sem título" }, m); setItems([]); setQuery(""); }}><img src={getImageUrl(m.poster_path, "w92")} alt="" className="h-14 w-10 shrink-0 rounded-md object-cover" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{m.title || m.name}</span><span className="text-[0.625rem] text-white/45">{m.media_type === "movie" ? "Filme" : "Série"} · {(m.release_date || m.first_air_date || "").slice(0, 4)}</span></span><Plus size={16} /></button>)}</div>}
  </div>;
}

export default function AdminPage() {
  const [state, setState] = useState<State | null>(null), [content, setContent] = useState<SiteContent>(structuredClone(DEFAULT_SITE_CONTENT));
  const [section, setSection] = useState<Section>("highlights"), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [password, setPassword] = useState(""), [error, setError] = useState("");
  const [libraryType, setLibraryType] = useState<"films" | "books">("films"), [libraryQuery, setLibraryQuery] = useState("");
  const [loginVisible, setLoginVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{ title: string; description: string; confirmLabel?: string; destructive?: boolean; onConfirm: () => void | Promise<void> } | null>(null);
  const navigate = useNavigate();
  const client = useQueryClient(), importInput = useRef<HTMLInputElement>(null);
  const dirty = !!state && JSON.stringify(content) !== JSON.stringify(state.draft);
  const unpublished = !!state && JSON.stringify(content) !== JSON.stringify(state.published);
  const install = (data: State) => { const draft = data.draft?.version === 1 ? parseSiteContent(data.draft) : structuredClone(DEFAULT_SITE_CONTENT); const published = data.published?.version === 1 ? parseSiteContent(data.published) : structuredClone(DEFAULT_SITE_CONTENT); setState({ ...data, draft, published }); setContent(draft); };
  useEffect(() => { let live = true; adminRequest().then(data => { if (live) install(data); }).catch(e => { if (live && e.status !== 401) setError(e.message); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, []);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);
  useEffect(() => {
    const previous = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const old = previous?.content;
    const meta = previous || document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex, nofollow";
    if (!previous) document.head.append(meta);
    return () => { if (previous) previous.content = old ?? ""; else meta.remove(); };
  }, []);
  useEffect(() => {
    if (state) return;
    let sequence = "", lastKeyAt = 0;
    const reveal = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        sequence = ""; setLoginVisible(false); setPassword(""); setError("");
        return;
      }
      const target = event.target;
      if (loginVisible || event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.isComposing
        || target instanceof HTMLElement && (target.isContentEditable || target.closest("input,textarea,select"))) return;
      if (event.key.length !== 1) { sequence = ""; return; }
      const now = Date.now();
      sequence = `${now - lastKeyAt > 3000 ? "" : sequence}${event.key.toLowerCase()}`.slice(-4);
      lastKeyAt = now;
      if (sequence === "cris") { event.preventDefault(); sequence = ""; setLoginVisible(true); }
    };
    window.addEventListener("keydown", reveal);
    return () => window.removeEventListener("keydown", reveal);
  }, [state, loginVisible]);
  const update = (fn: (draft: SiteContent) => void) => setContent(current => { const next = structuredClone(current); fn(next); return next; });
  const move = (key: "highlights" | "notices" | "themes" | "collections", i: number, direction: number) => update(d => { const list = d[key] as { id: string }[]; [list[i], list[i + direction]] = [list[i + direction], list[i]]; });
  const remove = (key: "highlights" | "notices" | "themes" | "collections", i: number) => {
    setPendingConfirm({
      title: "Remover item do rascunho?",
      description: "Essa remoção afeta apenas o rascunho até que você publique as alterações.",
      confirmLabel: "Remover",
      destructive: true,
      onConfirm: () => update(d => { d[key].splice(i, 1); }),
    });
  };
  const login = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setError(""); try { await adminRequest("POST", { action: "login", password }); setPassword(""); install(await adminRequest()); } catch (e) { setError(e instanceof Error ? e.message : "Erro ao entrar."); } finally { setBusy(false); } };
  const executeSave = async (publish: boolean) => {
    if (!state || busy) return;
    setBusy(true); setError("");
    try { const valid = parseSiteContent(content); install(await adminRequest(publish ? "POST" : "PUT", { action: publish ? "publish" : "save", revision: state.revision, content: valid })); if (publish) await client.invalidateQueries({ queryKey: ["published-site-content"] }); notify.success(publish ? "Alterações publicadas" : "Rascunho salvo"); }
    catch (e) { const err = e as Error & { status?: number }; setError(err.message); if (err.status === 401) { notify.error("Sua sessão expirou. Exporte o rascunho antes de entrar novamente."); } }
    finally { setBusy(false); }
  };
  const save = (publish: boolean) => {
    if (!state || busy) return;
    if (publish) {
      setPendingConfirm({
        title: "Publicar alterações?",
        description: "Estas alterações ficarão visíveis para todos os visitantes do site.",
        confirmLabel: "Publicar",
        onConfirm: () => executeSave(true),
      });
      return;
    }
    void executeSave(false);
  };
  const exportContent = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: "application/json" })); const link = document.createElement("a"); link.href = url; link.download = "foice-filme-rascunho.json"; link.click(); URL.revokeObjectURL(url); };
  const importContent = async (file?: File) => { if (!file) return; try { if (file.size > 350000) throw new Error("Arquivo maior que 350 KB."); const next = parseSiteContent(JSON.parse(await file.text())); setPendingConfirm({ title: "Substituir rascunho?", description: "O conteúdo atual do rascunho será substituído pelo arquivo importado. Revise antes de publicar.", confirmLabel: "Importar", onConfirm: () => { setContent(next); notify.success("Importado para o rascunho; revise antes de publicar."); } }); } catch (e) { notify.error(e instanceof Error ? e.message : "Arquivo inválido."); } if (importInput.current) importInput.current.value = ""; };
  const title = sections.find(s => s.id === section)?.label || "";

  if (loading || !state) return <main className="min-h-screen bg-[#0b0b0b]">
    {!loading && loginVisible && <form onSubmit={login} aria-label="Acesso administrativo" className="fixed bottom-6 right-4 w-[260px] max-w-[calc(100vw-2rem)] sm:right-6">
      <div className="flex items-center rounded-xl border border-white/10 bg-[#121212] px-3 shadow-lg">
        <input aria-label="Senha administrativa" autoFocus autoComplete="current-password" type="password" required maxLength={128} placeholder="Senha" disabled={busy} value={password} onChange={e => setPassword(e.target.value)} className="h-11 min-w-0 flex-1 bg-transparent text-sm text-white/75 outline-none placeholder:text-white/25" />
        <button aria-label="Entrar" type="submit" disabled={busy || !password} className="grid h-10 w-9 shrink-0 place-items-center rounded-lg text-white/40 transition-colors hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/50 disabled:opacity-25">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={15} />}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 px-1 text-[0.625rem] leading-5 text-red-300/65">{error}</p>}
    </form>}
  </main>;

  return <div className="admin-root min-h-screen text-white"><div className="mx-auto max-w-[1500px] lg:grid lg:grid-cols-[225px_1fr]">
    <aside className="border-b border-white/[0.07] px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:px-5 lg:py-8">
      <Link to="/" onClick={e => { if (dirty) { e.preventDefault(); setPendingConfirm({ title: "Sair com alterações não salvas?", description: "As alterações do rascunho que não foram salvas serão perdidas.", confirmLabel: "Sair mesmo assim", destructive: true, onConfirm: () => navigate("/") }); } }} className="flex items-center gap-3"><img src="/logo-cover.png" alt="" className="h-10 w-12 object-contain" /><div><p className="text-sm font-bold tracking-wide">FOICE & FILME</p><p className="mt-1 text-[0.625rem] text-white/40">ESTÚDIO EDITORIAL</p></div></Link>
      <nav aria-label="Seções do painel" className="-mx-1 mt-6 flex gap-1 overflow-x-auto pb-1 lg:mt-10 lg:flex-col lg:overflow-visible">{sections.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setSection(id)} aria-current={section === id ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-xs transition-colors ${section === id ? "bg-red-500/10 font-semibold text-red-300" : "text-white/50 hover:bg-white/5 hover:text-white"}`}><Icon size={17} />{label}{section === id && <ChevronRight size={14} className="ml-auto hidden lg:block" />}</button>)}</nav>
      <div className="mt-5 flex items-center justify-between gap-2 lg:mt-auto lg:block"><p className="text-[0.625rem] text-white/35">{state.mode === "local" ? "Prévia local · arquivos neste computador" : "Supabase · edição protegida"}</p><button className="mt-2 flex min-h-10 items-center gap-2 text-xs text-white/50 hover:text-red-300" onClick={() => {
        const doLogout = async () => { try { await adminRequest("POST", { action: "logout" }); setState(null); setLoginVisible(false); setPassword(""); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Erro ao sair."); } };
        if (dirty) setPendingConfirm({ title: "Sair sem salvar o rascunho?", description: "Alterações ainda não salvas no rascunho serão perdidas.", confirmLabel: "Sair do painel", destructive: true, onConfirm: doLogout });
        else void doLogout();
      }}><LogOut size={15} />Sair do painel</button></div>
    </aside>
    <main className="min-w-0 px-4 pb-28 pt-7 sm:px-8 lg:px-12 lg:pt-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-[0.625rem] uppercase tracking-[0.2em] text-white/35">Curadoria e identidade</p><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1></div><div className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-[0.625rem] text-white/50"><span className={`h-1.5 w-1.5 rounded-full ${dirty ? "bg-amber-400" : "bg-emerald-400"}`} />{dirty ? "Alterações não salvas" : unpublished ? "Rascunho salvo · não publicado" : "Tudo publicado"} · rev. {state.revision}</div></header>
      {error && <div role="alert" className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs leading-6 text-red-200">{error}<button className="ml-4 underline" onClick={() => {
        const reload = async () => { try { install(await adminRequest()); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Erro ao recarregar."); } };
        if (dirty) setPendingConfirm({ title: "Recarregar e descartar alterações locais?", description: "Exporte o rascunho antes se precisar preservá-las.", confirmLabel: "Recarregar", destructive: true, onConfirm: reload });
        else void reload();
      }}>Recarregar</button></div>}
      <fieldset disabled={busy} className="min-w-0 space-y-4">
      {section === "highlights" && <><p className="admin-help">Escolha os títulos e use as setas para definir a ordem. Sem destaques ativos, o site usa os títulos em alta automaticamente.</p><MediaPicker onSelect={ref => update(d => { if (d.highlights.some(h => h.type === ref.type && h.tmdbId === ref.tmdbId)) return; if (d.highlights.length < 12) d.highlights.push({ ...ref, enabled: true, subtitle: "" }); else notify.error("Limite de 12 destaques."); })} />{content.highlights.map((item, i) => <Card key={item.id}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold"><span className="mr-3 text-red-400/70">{String(i + 1).padStart(2, "0")}</span>{item.title}</h2><Order index={i} total={content.highlights.length} move={direction => move("highlights", i, direction)} remove={() => remove("highlights", i)} /></div><p className="mt-1 text-[0.625rem] text-white/40">{item.type === "movie" ? "Filme" : "Série"} · TMDB {item.tmdbId}</p><div className="mt-4"><Field label="Descrição alternativa (vazio usa a sinopse original)"><textarea className={inputClass} rows={2} maxLength={500} value={item.subtitle} onChange={e => update(d => { d.highlights[i].subtitle = e.target.value; })} /></Field></div><Toggle label="Exibir este destaque" value={item.enabled} onChange={v => update(d => { d.highlights[i].enabled = v; })} /></Card>)}</>}
      {section === "notices" && <><p className="admin-help">Comunique novidades no site. Agende a exibição ou deixe as datas vazias para publicar imediatamente.</p><button className="admin-button" disabled={content.notices.length >= 20} onClick={() => update(d => { d.notices.push({ id: uid(), title: "Novo aviso", message: "", href: "", enabled: true, start: "", end: "" }); })}><Plus size={16} />Criar aviso</button>{content.notices.map((n, i) => <Card key={n.id}><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">{n.title || "Aviso"}</h2><Order index={i} total={content.notices.length} move={dir => move("notices", i, dir)} remove={() => remove("notices", i)} /></div><div className="grid gap-4"><Field label="Título"><input className={inputClass} value={n.title} maxLength={120} onChange={e => update(d => { d.notices[i].title = e.target.value; })} /></Field><Field label="Mensagem"><textarea rows={3} className={inputClass} maxLength={1200} value={n.message} onChange={e => update(d => { d.notices[i].message = e.target.value; })} /></Field><Field label="Link opcional"><input placeholder="/biblioteca ou https://..." className={inputClass} value={n.href} onChange={e => update(d => { d.notices[i].href = e.target.value; })} /></Field><Schedule value={n} onChange={v => update(d => { Object.assign(d.notices[i], v); })} /></div><Toggle label="Aviso ativo" value={n.enabled} onChange={v => update(d => { d.notices[i].enabled = v; })} /></Card>)}</>}
      {section === "themes" && <><p className="admin-help">Crie uma identidade temporária para datas e mostras especiais. Se houver sobreposição, o primeiro tema ativo da lista tem prioridade. A prévia abaixo não altera o site antes da publicação.</p><button className="admin-button" disabled={content.themes.length >= 12} onClick={() => update(d => { d.themes.push({ id: uid(), name: "Novo tema", accent: "#e50914", background: "#100d10", enabled: true, start: "", end: "" }); })}><Plus size={16} />Criar tema especial</button>{content.themes.map((t, i) => <Card key={t.id}><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">{t.name}</h2><Order index={i} total={content.themes.length} move={dir => move("themes", i, dir)} remove={() => remove("themes", i)} /></div><div className="grid gap-4"><Field label="Nome do tema"><input className={inputClass} maxLength={80} value={t.name} onChange={e => update(d => { d.themes[i].name = e.target.value; })} /></Field><div className="grid grid-cols-2 gap-4"><Field label="Cor de destaque"><input type="color" className={`${inputClass} !p-1`} value={t.accent} onChange={e => update(d => { d.themes[i].accent = e.target.value; })} /></Field><Field label="Fundo (prefira tons escuros)"><input type="color" className={`${inputClass} !p-1`} value={t.background} onChange={e => update(d => { d.themes[i].background = e.target.value; })} /></Field></div><div className="rounded-2xl border border-white/10 p-6" style={{ background: t.background }}><p className="text-[0.625rem] uppercase tracking-widest" style={{ color: t.accent }}>Mostra especial</p><h3 className="mt-2 text-xl font-bold text-white">{t.name}</h3><span className="mt-4 inline-block rounded-full px-5 py-2 text-xs font-semibold text-white" style={{ background: t.accent }}>Conheça a seleção</span></div><Schedule value={t} onChange={v => update(d => { Object.assign(d.themes[i], v); })} /></div><Toggle label="Tema ativo" value={t.enabled} onChange={v => update(d => { d.themes[i].enabled = v; })} /></Card>)}</>}
      {section === "collections" && <><p className="admin-help">Monte fileiras editoriais na página inicial. A ordem dos títulos e das categorias é a mesma exibida no site.</p><button className="admin-button" disabled={content.collections.length >= 15} onClick={() => update(d => { d.collections.push({ id: uid(), title: "Escolha do editor", enabled: true, items: [] }); })}><Plus size={16} />Criar categoria</button>{content.collections.map((c, i) => <Card key={c.id}><div className="mb-4 flex items-center justify-between gap-2"><h2 className="text-sm font-semibold">{c.title}</h2><Order index={i} total={content.collections.length} move={dir => move("collections", i, dir)} remove={() => remove("collections", i)} /></div><Field label="Nome da categoria"><input className={inputClass} maxLength={120} value={c.title} onChange={e => update(d => { d.collections[i].title = e.target.value; })} /></Field><Toggle label="Exibir na página inicial" value={c.enabled} onChange={v => update(d => { d.collections[i].enabled = v; })} /><MediaPicker onSelect={ref => update(d => { if (d.collections[i].items.length < 40 && !d.collections[i].items.some(m => m.type === ref.type && m.tmdbId === ref.tmdbId)) d.collections[i].items.push(ref); })} /><div className="mt-3 divide-y divide-white/5">{c.items.map((m, j) => <div key={m.id} className="flex items-center justify-between gap-2 py-2"><span className="text-xs">{m.title}</span><Order index={j} total={c.items.length} move={dir => update(d => { const a = d.collections[i].items; [a[j], a[j + dir]] = [a[j + dir], a[j]]; })} remove={() => update(d => { d.collections[i].items.splice(j, 1); })} /></div>)}</div></Card>)}</>}
      {section === "library" && <><p className="admin-help">Edite o acervo sem alterar o código. Os livros continuam em “Em breve” até você ativá-los.</p><Card><Toggle label="Usar o acervo personalizado abaixo" value={content.library.custom} onChange={v => update(d => { d.library.custom = v; })} /><Toggle label="Habilitar a seção de livros" value={content.library.booksEnabled} onChange={v => update(d => { d.library.booksEnabled = v; })} /><button className="admin-button mt-3" onClick={() => {
        const importFilms = () => update(d => { d.library.films = structuredClone(leftLibraryCatalog.filmes); d.library.custom = true; });
        if (content.library.films.length) setPendingConfirm({ title: "Substituir filmes do rascunho?", description: "Os filmes atuais do rascunho serão substituídos pelo catálogo original do site.", confirmLabel: "Substituir", destructive: true, onConfirm: importFilms });
        else importFilms();
      }}><Library size={15} />Importar os filmes atuais do site</button></Card><div className="flex flex-wrap gap-2"><button className={`admin-button ${libraryType === "films" ? "admin-primary" : ""}`} onClick={() => { setLibraryType("films"); setEditingEntry(null); }}>Filmes</button><button className={`admin-button ${libraryType === "books" ? "admin-primary" : ""}`} onClick={() => { setLibraryType("books"); setEditingEntry(null); }}>Livros</button><span className="ml-auto self-center text-xs text-white/40">{content.library[libraryType].length} itens</span></div>{libraryType === "films" && <MediaPicker onSelect={(ref, m) => update(d => { if (d.library.films.length >= 150) return; d.library.custom = true; d.library.films.push({ id: ref.id, title: ref.title, href: `/details/${ref.type}/${ref.tmdbId}`, author: "", year: (m.release_date || m.first_air_date || "").slice(0, 4), description: m.overview || "", image: m.poster_path ? getImageUrl(m.poster_path, "w342") : "" }); })} />}<button className="admin-button" disabled={content.library[libraryType].length >= 150} onClick={() => { const id = uid(); update(d => { d.library.custom = true; d.library[libraryType].push({ id, title: "Novo título", href: "", author: "", year: "", image: "", description: "" }); }); setEditingEntry(id); }}><Plus size={15} />Adicionar manualmente</button><input className={inputClass} aria-label="Filtrar acervo" placeholder="Filtrar títulos do acervo" value={libraryQuery} onChange={e => setLibraryQuery(e.target.value)} />{content.library[libraryType].map((entry, i) => (!libraryQuery || `${entry.title} ${entry.author}`.toLocaleLowerCase().includes(libraryQuery.toLocaleLowerCase())) && <Card key={entry.id}><div className="flex items-center justify-between gap-2"><button className="flex min-h-10 flex-1 items-center gap-2 text-left text-xs font-semibold" onClick={() => setEditingEntry(editingEntry === entry.id ? null : entry.id)}><ChevronRight size={15} className={editingEntry === entry.id ? "rotate-90" : ""} />{entry.title}</button><Order index={i} total={content.library[libraryType].length} move={dir => update(d => { const a = d.library[libraryType]; [a[i], a[i + dir]] = [a[i + dir], a[i]]; })} remove={() => setPendingConfirm({ title: "Remover título do acervo?", description: `Remover “${entry.title}” do rascunho atual.`, confirmLabel: "Remover", destructive: true, onConfirm: () => update(d => { d.library[libraryType].splice(i, 1); }) })} /></div>{editingEntry === entry.id && <div className="mt-4 grid gap-4">{([['title', 'Título'], ['author', 'Diretor ou autor'], ['year', 'Ano'], ['href', 'Link do conteúdo (caminho do site ou HTTPS)'], ['image', 'Imagem (TMDB, Supabase ou caminho local)']] as const).map(([key, label]) => <Field key={key} label={label}><input className={inputClass} value={entry[key] || ""} onChange={e => update(d => { (d.library[libraryType][i] as LibraryEntry)[key] = e.target.value; })} /></Field>)}<Field label="Descrição"><textarea className={inputClass} rows={3} value={entry.description || ""} maxLength={1500} onChange={e => update(d => { d.library[libraryType][i].description = e.target.value; })} /></Field></div>}</Card>)}</>}
      {section === "appearance" && <><p className="admin-help">Ajuste detalhes da experiência e da identidade sem mexer na base do site.</p><Card><div className="grid gap-5"><Field label="Slogan"><input className={inputClass} maxLength={100} value={content.appearance.slogan} onChange={e => update(d => { d.appearance.slogan = e.target.value; })} /></Field><Field label="Mensagem adicional no rodapé"><textarea className={inputClass} rows={2} maxLength={300} value={content.appearance.footerNote} onChange={e => update(d => { d.appearance.footerNote = e.target.value; })} /></Field><Field label={`Intervalo dos destaques: ${content.appearance.heroSeconds} segundos`}><input className="accent-red-500" type="range" min={3} max={30} step={0.5} value={content.appearance.heroSeconds} onChange={e => update(d => { d.appearance.heroSeconds = Number(e.target.value); })} /></Field><Field label={`Intensidade dos símbolos de fundo: ${Math.round(content.appearance.patternOpacity * 100)}%`}><input className="accent-red-500" type="range" min={0} max={2} step={0.05} value={content.appearance.patternOpacity} onChange={e => update(d => { d.appearance.patternOpacity = Number(e.target.value); })} /></Field><Toggle label="Exibir as categorias automáticas do catálogo inicial" value={content.appearance.showDefaultRows} onChange={v => update(d => { d.appearance.showDefaultRows = v; })} /></div></Card></>}
      {section === "history" && <><p className="admin-help">As últimas 10 publicações ficam disponíveis para restauração. Restaurar prepara um rascunho; o site só muda quando você publicar.</p><Card><h2 className="text-sm font-semibold">Backup editorial</h2><p className="mt-2 text-xs leading-6 text-white/45">Exporte o conteúdo para guardar uma cópia ou importe um arquivo previamente exportado.</p><div className="mt-4 flex flex-wrap gap-2"><button className="admin-button" onClick={exportContent}><Download size={15} />Exportar rascunho</button><button className="admin-button" onClick={() => importInput.current?.click()}><Upload size={15} />Importar arquivo</button><input ref={importInput} type="file" accept="application/json,.json" className="hidden" onChange={e => void importContent(e.target.files?.[0])} /></div></Card>{state.history.filter(h => h.content?.version === 1).map((h, i) => <Card key={`${h.at}-${i}`}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xs font-semibold">Versão anterior · {new Date(h.at).toLocaleString("pt-BR")}</h2><p className="mt-2 text-xs text-white/40">{h.content.highlights.length} destaques · {h.content.collections.length} categorias</p></div><button className="admin-button" onClick={() => setPendingConfirm({ title: "Restaurar versão anterior?", description: "Esta versão será carregada no rascunho atual. Revise e publique quando estiver pronto.", confirmLabel: "Restaurar rascunho", onConfirm: () => { setContent(parseSiteContent(h.content)); notify.success("Versão carregada no rascunho."); } })}>Restaurar rascunho</button></div></Card>)}{!state.history.length && <Card><p className="text-xs text-white/40">O histórico aparece após a primeira publicação.</p></Card>}</>}
      </fieldset>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#141014] px-4 py-3 shadow-2xl lg:left-[max(225px,calc((100vw-1500px)/2+225px))]"><div className="mx-auto flex max-w-5xl items-center justify-between gap-3"><a href="/" target="_blank" rel="noopener noreferrer" className="hidden text-xs text-white/45 hover:text-white sm:inline">Abrir site ↗</a><div className="ml-auto flex gap-2"><button className="admin-button" disabled={busy || !dirty} onClick={() => save(false)}><Save size={15} />Salvar rascunho</button><button className="admin-button admin-primary" disabled={busy || !unpublished} onClick={() => save(true)}>{busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}Publicar</button></div></div></div>
    </main>
  </div>
  <AlertDialog open={pendingConfirm !== null} onOpenChange={(open) => { if (!open) setPendingConfirm(null); }}>
    <AlertDialogContent className="border-white/10 bg-[#171214] text-white">
      <AlertDialogHeader>
        <AlertDialogTitle>{pendingConfirm?.title}</AlertDialogTitle>
        <AlertDialogDescription className="text-white/65">{pendingConfirm?.description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel className="border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white">Cancelar</AlertDialogCancel>
        <AlertDialogAction
          onClick={() => {
            const action = pendingConfirm?.onConfirm;
            setPendingConfirm(null);
            if (action) void action();
          }}
          className={pendingConfirm?.destructive ? "bg-red-600 text-white hover:bg-red-700" : "bg-primary text-white hover:bg-red-700"}
        >
          {pendingConfirm?.confirmLabel || "Confirmar"}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
  </div>;
}
