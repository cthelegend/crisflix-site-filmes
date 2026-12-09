import { useState } from "react";
import { Check, Copy, ExternalLink, Globe, HelpCircle, RefreshCw, ShieldCheck, Smartphone, Monitor } from "lucide-react";
import { useIsFullscreen } from "@/hooks/use-fullscreen";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface PlayerTroubleshootButtonProps {
  onReload?: () => void;
}

export default function PlayerTroubleshootButton({ onReload }: PlayerTroubleshootButtonProps) {
  const fullscreen = useIsFullscreen();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"warp" | "dns">("warp");
  const [copied, setCopied] = useState<string | null>(null);

  if (fullscreen) return null;

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied((current) => (current === value ? null : current)), 1800);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="player-help-button absolute bottom-14 right-3 z-20 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3.5 py-2 text-xs font-medium text-white/90 shadow-lg backdrop-blur-md transition-colors hover:border-primary/60 hover:bg-black/90 hover:text-white sm:bottom-16 sm:right-5"
        >
          <HelpCircle size={15} className="shrink-0 text-primary" />
          <span>Não rodou?</span>
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] max-w-[calc(100vw-24px)] overflow-y-auto rounded-3xl border border-white/10 bg-[#141113] p-5 text-white shadow-2xl sm:max-w-lg sm:p-6">
        <DialogHeader>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.26em] text-primary">Solução rápida</p>
          <DialogTitle className="text-xl font-bold text-white sm:text-2xl">O player não carregou?</DialogTitle>
          <DialogDescription className="text-xs leading-6 text-white/65 sm:text-sm">
            Algumas operadoras bloqueiam o servidor do player pelo DNS padrão. Ativar o{" "}
            <strong className="text-white">1.1.1.1 + Warp</strong> (da Cloudflare) resolve na maioria dos casos em menos de 1 minuto.
          </DialogDescription>
        </DialogHeader>

        <div role="tablist" aria-label="Método de configuração" className="mt-2 grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "warp"}
            onClick={() => setTab("warp")}
            className={`min-h-10 rounded-full px-3 text-xs font-semibold transition-colors ${
              tab === "warp" ? "bg-primary text-white" : "text-white/65 hover:text-white"
            }`}
          >
            App 1.1.1.1 + Warp
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "dns"}
            onClick={() => setTab("dns")}
            className={`min-h-10 rounded-full px-3 text-xs font-semibold transition-colors ${
              tab === "dns" ? "bg-primary text-white" : "text-white/65 hover:text-white"
            }`}
          >
            DNS no navegador/sistema
          </button>
        </div>

        {tab === "warp" ? (
          <div className="mt-2 space-y-3 text-xs leading-6 text-white/75">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="flex items-center gap-2 font-semibold text-white">
                <Smartphone size={15} className="text-primary" /> Celular (Android ou iPhone)
              </h3>
              <ol className="mt-2 list-inside list-decimal space-y-1 text-white/70">
                <li>Instale o app gratuito <strong className="text-white">1.1.1.1 + Warp</strong> na loja do seu celular ou pelo site{" "}
                  <a href="https://one.one.one.one/" target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline underline-offset-4 hover:text-primary">
                    one.one.one.one
                  </a>.
                </li>
                <li>Abra o app, aceite os termos iniciais e ative o botão central (<strong className="text-white">Conectado</strong>).</li>
                <li>Volte para esta página e recarregue o player.</li>
              </ol>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="flex items-center gap-2 font-semibold text-white">
                <Monitor size={15} className="text-primary" /> Computador (Windows ou Mac)
              </h3>
              <ol className="mt-2 list-inside list-decimal space-y-1 text-white/70">
                <li>Baixe o <strong className="text-white">1.1.1.1 + Warp</strong> no site oficial{" "}
                  <a href="https://one.one.one.one/" target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline underline-offset-4 hover:text-primary">
                    one.one.one.one
                  </a>.
                </li>
                <li>Instale e clique no ícone da nuvem perto do relógio para ligar a chave.</li>
                <li>Se continuar bloqueado no modo DNS, troque nas configurações da engrenagem para <strong className="text-white">1.1.1.1 com WARP</strong>.</li>
              </ol>
            </div>
          </div>
        ) : (
          <div className="mt-2 space-y-3 text-xs leading-6 text-white/75">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="flex items-center gap-2 font-semibold text-white">
                <Globe size={15} className="text-primary" /> Sem instalar nada — direto no navegador
              </h3>
              <ol className="mt-2 list-inside list-decimal space-y-1 text-white/70">
                <li>Abra as <strong className="text-white">Configurações</strong> do Chrome, Edge ou Brave.</li>
                <li>Vá em <strong className="text-white">Privacidade e segurança → Segurança</strong>.</li>
                <li>Ative <strong className="text-white">Usar DNS seguro</strong> e escolha <strong className="text-white">Cloudflare (1.1.1.1)</strong>.</li>
              </ol>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="flex items-center gap-2 font-semibold text-white">
                <ShieldCheck size={15} className="text-primary" /> DNS manual (Android, Windows ou Roteador)
              </h3>
              <p className="mt-1.5 text-white/65">
                No Android (<em className="text-white/85">Rede e internet → DNS privado</em>), use o hostname abaixo:
              </p>
              <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2 font-mono text-[0.75rem] text-white">
                <span className="truncate">one.one.one.one</span>
                <button
                  type="button"
                  onClick={() => void copyText("one.one.one.one")}
                  className="inline-flex shrink-0 items-center gap-1 text-[0.6875rem] text-white/70 hover:text-white"
                >
                  {copied === "one.one.one.one" ? <><Check size={13} className="text-emerald-400" /> Copiado</> : <><Copy size={13} /> Copiar</>}
                </button>
              </div>
              <p className="mt-2.5 text-white/65">Em configurações de rede IPv4 (Windows/Roteador):</p>
              <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[0.75rem]">
                {["1.1.1.1", "1.0.0.1"].map((ip) => (
                  <button
                    key={ip}
                    type="button"
                    onClick={() => void copyText(ip)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-white hover:border-white/25"
                  >
                    <span>{ip}</span>
                    {copied === ip ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} className="text-white/55" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
          <a
            href="https://one.one.one.one/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            Site oficial 1.1.1.1 + Warp <ExternalLink size={14} />
          </a>
          <div className="flex gap-2">
            {onReload && (
              <Button
                type="button"
                onClick={() => {
                  onReload();
                  setOpen(false);
                }}
                className="h-11 gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw size={14} /> Recarregar player
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
