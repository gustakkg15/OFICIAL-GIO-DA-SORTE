import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Heart,
  Coffee,
  Copy,
  CheckCircle2,
  Sparkles,
  Share2,
  Server,
  Cloud,
  Code2,
  MessageSquare,
  Send,
  QrCode,
  ShieldCheck,
  CreditCard,
  ExternalLink,
  Globe,
  Download,
} from 'lucide-react';
import { RaffleSettings } from '../types';
import { generatePixBrCode } from '../utils/pixPayload';

interface SupportTabProps {
  settings: RaffleSettings;
  onUpdateSettings?: (patch: Partial<RaffleSettings>) => void;
}

export const SupportTab: React.FC<SupportTabProps> = () => {
  const [selectedMethod, setSelectedMethod] = useState<'pix' | 'paypal'>('pix');

  // Official verified contribution accounts - locked to developer
  const OFFICIAL_SUPPORT_EMAIL = 'giodasorte@gmail.com';
  const pixKey = OFFICIAL_SUPPORT_EMAIL;
  const paypalAccount = OFFICIAL_SUPPORT_EMAIL;

  const [copiedPixKey, setCopiedPixKey] = useState(false);
  const [copiedPixBrCode, setCopiedPixBrCode] = useState(false);
  const [copiedPaypal, setCopiedPaypal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [selectedPixAmount, setSelectedPixAmount] = useState<number | null>(5);
  const [customPixInput, setCustomPixInput] = useState<string>('');
  const [pixQrDataUrl, setPixQrDataUrl] = useState<string>('');

  const [messages, setMessages] = useState<{ id: string; name: string; text: string; date: string }[]>([]);

  const [authorInput, setAuthorInput] = useState('');
  const [messageInput, setMessageInput] = useState('');

  const pixPresets = [
    { amount: 2, label: 'R$ 2,00', subtitle: 'Um cafezinho', accentClass: 'text-gio-text-primary' },
    { amount: 5, label: 'R$ 5,00', subtitle: 'Moeda da sorte', accentClass: 'text-[#7CA0FF]' },
    { amount: 10, label: 'R$ 10,00', subtitle: 'Incentivo top', accentClass: 'text-[#35D07F]' },
    { amount: 25, label: 'R$ 25,00', subtitle: 'Super patrono', accentClass: 'text-amber-400' },
  ];

  const activePixAmount = useMemo(() => {
    if (customPixInput.trim() !== '') {
      const parsed = Number(customPixInput.replace(',', '.'));
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 999999.99) {
        return Math.round(parsed * 100) / 100;
      }
      return undefined;
    }
    return selectedPixAmount ?? undefined;
  }, [customPixInput, selectedPixAmount]);

  const pixBrCode = useMemo(() => {
    return generatePixBrCode({
      pixKey,
      merchantName: 'GIO DA SORTE',
      merchantCity: 'BRASIL',
      amount: activePixAmount,
    });
  }, [pixKey, activePixAmount]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(pixBrCode, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#061026',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setPixQrDataUrl(url);
      })
      .catch(() => {
        if (active) setPixQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [pixBrCode]);

  const handleCopyPix = () => {
    navigator.clipboard.writeText(pixKey);
    setCopiedPixKey(true);
    setTimeout(() => setCopiedPixKey(false), 2500);
  };

  const handleCopyPixBrCode = () => {
    if (!pixBrCode) return;
    navigator.clipboard.writeText(pixBrCode);
    setCopiedPixBrCode(true);
    setTimeout(() => setCopiedPixBrCode(false), 2500);
  };

  const handleCopyPaypal = () => {
    navigator.clipboard.writeText(paypalAccount);
    setCopiedPaypal(true);
    setTimeout(() => setCopiedPaypal(false), 2500);
  };

  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const getPaypalLink = (amount?: number) => {
    const clean = paypalAccount.trim();
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      return amount && clean.includes('paypal.me') ? `${clean}/${amount}BRL` : clean;
    }
    if (clean.includes('paypal.me/')) {
      const full = `https://${clean}`;
      return amount ? `${full}/${amount}BRL` : full;
    }
    const base = `https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=${encodeURIComponent(clean)}&item_name=${encodeURIComponent('Apoio ao GIO DA SORTE')}&currency_code=BRL`;
    return amount ? `${base}&amount=${amount}` : base;
  };

  const handleAddMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    const newMsg = {
      id: Date.now().toString(),
      name: authorInput.trim() || 'Apoiador Anônimo',
      text: messageInput.trim(),
      date: 'Agora',
    };
    setMessages([newMsg, ...messages]);
    setMessageInput('');
    setAuthorInput('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Gratitude Hero Banner */}
      <div className="bg-gradient-to-br from-[#0D1A3D] via-gio-surface to-gio-surface border border-[var(--gio-primary-border)] rounded-3xl p-6 sm:p-8 shadow-[var(--gio-shadow-sm)] relative overflow-hidden">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--gio-primary-soft)] border border-[var(--gio-primary-border)] text-[#93B4FF] text-xs font-bold uppercase tracking-wider">
            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
            <span>Colaboração &amp; Gratidão</span>
          </div>

          <h2 className="font-display font-black text-2xl sm:text-4xl text-gio-text-primary tracking-tight">
            Ajude a Manter o GIO DA SORTE Ativo e 100% Gratuito
          </h2>

          <p className="text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
            O <b className="text-gio-text-primary">GIO DA SORTE</b> foi desenvolvido com carinho para ser uma plataforma limpa, sem assinaturas pagas.
            Para garantir que os servidores rápidos, os bancos de dados e as ferramentas ao vivo continuem sempre
            disponíveis para a comunidade, você pode contribuir voluntariamente com qualquer valor via Pix ou PayPal,
            ou apoiar divulgando o projeto!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Direct Support with Pix & PayPal */}
        <div className="xl:col-span-7 space-y-6 min-w-0">
          <div className="bg-gio-surface border border-gio-border rounded-2xl p-5 sm:p-6 shadow-[var(--gio-shadow-sm)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gio-border">
              <div className="flex items-center gap-2 min-w-0">
                <Coffee className="w-5 h-5 text-[#7CA0FF] shrink-0" />
                <h3 className="font-display font-bold text-lg text-gio-text-primary truncate">Contribuição Espontânea</h3>
              </div>

              <div className="flex items-center p-1 bg-gio-bg-deep border border-gio-border rounded-xl">
                <button
                  type="button"
                  onClick={() => setSelectedMethod('pix')}
                  className={`min-h-[42px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    selectedMethod === 'pix'
                      ? 'bg-gio-primary text-white shadow-[var(--gio-shadow-primary)]'
                      : 'text-gio-text-secondary hover:text-gio-text-primary'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Pix</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMethod('paypal')}
                  className={`min-h-[42px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    selectedMethod === 'paypal'
                      ? 'bg-gio-primary text-white shadow-[var(--gio-shadow-primary)]'
                      : 'text-gio-text-secondary hover:text-gio-text-primary'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>PayPal</span>
                </button>
              </div>
            </div>

            {selectedMethod === 'pix' && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-gio-text-secondary">Transferência rápida e sem taxas</span>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#35D07F] bg-[#018D3E]/20 border border-[#018D3E]/40 px-2.5 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#35D07F]" />
                    <span>Chave Oficial Verificada</span>
                  </div>
                </div>

                <div className="bg-gio-surface-elevated border-2 border-[var(--gio-primary-border)] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93B4FF]">
                      <QrCode className="w-4 h-4" />
                      <span>Chave Pix Oficial</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold bg-gio-bg-deep border border-[var(--gio-primary-border)] text-[#93B4FF] px-2 py-0.5 rounded-full">
                      Instantâneo 24h
                    </span>
                  </div>

                  <div className="p-3.5 bg-gio-bg-deep rounded-xl border border-gio-border flex flex-wrap items-center justify-between gap-3">
                    <div className="font-mono text-sm sm:text-base font-bold text-gio-text-primary break-all select-all">
                      {pixKey}
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyPix}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs flex items-center gap-1.5 transition shrink-0 active:scale-95 shadow-[var(--gio-shadow-primary)] cursor-pointer"
                    >
                      {copiedPixKey ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#35D07F]" />
                          <span>Copiada!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copiar Chave</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gio-text-secondary">
                        Escolha um valor para gerar o QR Code Pix:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <label htmlFor="support-custom-pix" className="text-[11px] text-[#8DA8D6]">
                          Outro valor:
                        </label>
                        <div className="relative flex items-center">
                          <span className="absolute left-2.5 text-[11px] font-mono text-[#8DA8D6] pointer-events-none">
                            R$
                          </span>
                          <input
                            id="support-custom-pix"
                            type="text"
                            inputMode="decimal"
                            value={customPixInput}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/[^0-9.,]/g, '');
                              setCustomPixInput(cleaned);
                              if (cleaned.trim() !== '') {
                                setSelectedPixAmount(null);
                              }
                            }}
                            placeholder="Livre"
                            className="w-24 min-h-[34px] pl-8 pr-2 py-1 rounded-lg bg-gio-bg-deep border border-gio-border focus:border-[#5CA4FF] text-xs font-mono text-white placeholder:text-[#6C82A6] focus:outline-none tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-center text-xs">
                      {pixPresets.map((preset) => {
                        const isSelected = customPixInput.trim() === '' && selectedPixAmount === preset.amount;
                        return (
                          <button
                            key={preset.amount}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setCustomPixInput('');
                              setSelectedPixAmount(preset.amount);
                            }}
                            className={`min-w-0 min-h-[58px] p-2.5 rounded-xl border transition active:scale-[0.97] cursor-pointer text-center ${
                              isSelected
                                ? 'bg-[#0866F5]/22 border-[#5CA4FF] shadow-[0_0_16px_rgba(8,102,245,0.3)]'
                                : 'bg-gio-bg-deep border-gio-border hover:border-[#5CA4FF]/65 hover:bg-gio-surface-interactive'
                            }`}
                          >
                            <span className={`font-bold tabular-nums block ${preset.accentClass}`}>
                              {preset.label}
                            </span>
                            <span className="text-[10px] text-gio-text-secondary block mt-0.5">
                              {preset.subtitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {pixQrDataUrl && (
                      <div className="p-4 rounded-2xl bg-gio-bg-deep border border-[#5CA4FF]/45 space-y-3.5 animate-in fade-in duration-150">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <QrCode className="w-4 h-4 text-[#35D07F] shrink-0" aria-hidden="true" />
                              <span className="tabular-nums">
                                {activePixAmount !== undefined
                                  ? `QR Code Pix · R$ ${activePixAmount.toFixed(2).replace('.', ',')}`
                                  : 'QR Code Pix · Valor livre'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#9FB3D1] truncate mt-0.5">
                              Chave Pix: <span className="font-mono text-white">{pixKey}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleCopyPixBrCode}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs inline-flex items-center gap-1.5 transition active:scale-95 shadow-[var(--gio-shadow-primary)] whitespace-nowrap cursor-pointer"
                            >
                              {copiedPixBrCode ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#35D07F]" aria-hidden="true" />
                                  <span>Código Copiado!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Pix Copia e Cola</span>
                                </>
                              )}
                            </button>
                            <a
                              href={pixQrDataUrl}
                              download={`pix-gio-da-sorte${activePixAmount ? `-${activePixAmount.toFixed(2)}` : ''}.png`}
                              title="Baixar imagem do QR Code Pix"
                              aria-label="Baixar imagem do QR Code Pix"
                              className="min-w-[38px] min-h-[38px] px-2.5 rounded-lg bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-[#93C5FD] hover:text-white inline-flex items-center justify-center transition active:scale-95"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          {/* White quiet-zone frame preserved intentionally for reliable bank camera scanning */}
                          <div className="p-2.5 bg-white rounded-2xl shadow-md shrink-0">
                            <img
                              src={pixQrDataUrl}
                              alt={`QR Code Pix ${
                                activePixAmount !== undefined
                                  ? `de R$ ${activePixAmount.toFixed(2).replace('.', ',')}`
                                  : 'valor livre'
                              } para ${pixKey}`}
                              className="w-40 h-40 sm:w-44 sm:h-44 object-contain rounded-lg"
                            />
                          </div>

                          <div className="space-y-2.5 text-xs text-gio-text-secondary text-center sm:text-left min-w-0 flex-1 w-full">
                            <p className="font-semibold text-white">
                              Escaneie pelo aplicativo do seu banco
                            </p>
                            <p className="text-[11px] leading-relaxed">
                              {activePixAmount !== undefined ? (
                                <>
                                  O valor de{' '}
                                  <strong className="text-[#35D07F] tabular-nums">
                                    R$ {activePixAmount.toFixed(2).replace('.', ',')}
                                  </strong>{' '}
                                  e a chave <strong className="font-mono text-white">{pixKey}</strong> já vão preenchidos automaticamente.
                                </>
                              ) : (
                                <>
                                  A chave <strong className="font-mono text-white">{pixKey}</strong> já vai preenchida e você define o valor no app do banco.
                                </>
                              )}
                            </p>
                            <div className="p-2 rounded-lg bg-[#061026]/80 border border-white/10 font-mono text-[10px] text-[#8DA8D6] truncate select-all">
                              {pixBrCode}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {selectedMethod === 'paypal' && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-gio-text-secondary">Cartão de crédito, saldo PayPal e suporte internacional</span>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#93B4FF] bg-[var(--gio-primary-soft)] border border-[var(--gio-primary-border)] px-2.5 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Conta Oficial Verificada</span>
                  </div>
                </div>

                <div className="bg-gio-surface-elevated border-2 border-[var(--gio-primary-border)] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93B4FF]">
                      <Globe className="w-4 h-4" />
                      <span>Conta PayPal Oficial</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold bg-gio-bg-deep border border-[var(--gio-primary-border)] text-[#93B4FF] px-2 py-0.5 rounded-full">
                      Cartão &amp; Global
                    </span>
                  </div>

                  <div className="p-3.5 bg-gio-bg-deep rounded-xl border border-gio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="font-mono text-sm sm:text-base font-bold text-gio-text-primary break-all select-all">
                      {paypalAccount}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleCopyPaypal}
                        className="min-h-[40px] px-3 py-2 rounded-lg bg-gio-surface-elevated hover:bg-gio-surface-interactive text-gio-text-primary font-bold text-xs flex items-center gap-1.5 transition active:scale-95 border border-gio-border cursor-pointer"
                      >
                        {copiedPaypal ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#35D07F]" />
                            <span>Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>

                      <a
                        href={getPaypalLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3.5 py-2 rounded-lg bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-[var(--gio-shadow-primary)]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir PayPal</span>
                      </a>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-gio-text-secondary block">Valores sugeridos com 1 clique:</span>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-center text-xs">
                      <a
                        href={getPaypalLink(5)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 p-2.5 bg-gio-bg-deep hover:bg-gio-surface-interactive border border-gio-border hover:border-gio-primary rounded-xl transition group block"
                      >
                        <span className="font-bold text-gio-text-primary group-hover:text-[#93B4FF] block">R$ 5,00</span>
                        <span className="text-[10px] text-gio-text-secondary">Moeda da sorte 🪙</span>
                      </a>
                      <a
                        href={getPaypalLink(15)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 p-2.5 bg-gio-bg-deep hover:bg-gio-surface-interactive border border-gio-border hover:border-gio-primary rounded-xl transition group block"
                      >
                        <span className="font-bold text-[#7CA0FF] block">R$ 15,00</span>
                        <span className="text-[10px] text-gio-text-secondary">Apoio mensal ☕</span>
                      </a>
                      <a
                        href={getPaypalLink(30)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 p-2.5 bg-gio-bg-deep hover:bg-gio-surface-interactive border border-gio-border hover:border-gio-primary rounded-xl transition group block"
                      >
                        <span className="font-bold text-[#35D07F] block">R$ 30,00</span>
                        <span className="text-[10px] text-gio-text-secondary">Incentivo live 🚀</span>
                      </a>
                      <a
                        href={getPaypalLink(60)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 p-2.5 bg-gio-bg-deep hover:bg-gio-surface-interactive border border-gio-border hover:border-gio-primary rounded-xl transition group block"
                      >
                        <span className="font-bold text-amber-400 block">R$ 60,00+</span>
                        <span className="text-[10px] text-gio-text-secondary">Super patrono 👑</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="text-xs text-gio-text-secondary flex items-center gap-1.5 justify-center">
              <ShieldCheck className="w-4 h-4 text-[#35D07F] shrink-0" />
              <span>Contribuição direta, segura e voluntária sem intermediários</span>
            </div>
          </div>

          {/* Transparent Cost Breakdown */}
          <div className="gio-glass rounded-[24px] p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-gio-text-primary flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7CA0FF]" />
              <span>Onde Sua Colaboração é Aplicada?</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 bg-gio-bg-deep border border-gio-border rounded-xl space-y-1">
                <Server className="w-5 h-5 text-[#7CA0FF]" />
                <h4 className="font-bold text-gio-text-primary">Servidores &amp; Tráfego</h4>
                <p className="text-gio-text-secondary text-[11px]">
                  Mantém a resposta instantânea e o tempo de atividade 24/7 sem lentidões.
                </p>
              </div>

              <div className="p-3.5 bg-gio-bg-deep border border-gio-border rounded-xl space-y-1">
                <Cloud className="w-5 h-5 text-[#7CA0FF]" />
                <h4 className="font-bold text-gio-text-primary">Nuvem &amp; Banco de Dados</h4>
                <p className="text-gio-text-secondary text-[11px]">
                  Armazenamento seguro das contas de sorteadores e bilhetes de sorteios.
                </p>
              </div>

              <div className="p-3.5 bg-gio-bg-deep border border-gio-border rounded-xl space-y-1">
                <Code2 className="w-5 h-5 text-[#35D07F]" />
                <h4 className="font-bold text-gio-text-primary">Evolução &amp; Inovação</h4>
                <p className="text-gio-text-secondary text-[11px]">
                  Criação contínua de novos modos como Roleta, Battle Royale e Overlays.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-5 space-y-6 min-w-0">
          <div className="gio-glass rounded-[24px] p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-gio-text-primary flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#7CA0FF]" />
              <span>Apoie Sem Gastar Nada</span>
            </h3>

            <p className="text-xs text-gio-text-secondary">
              Divulgar o GIO DA SORTE nos seus grupos, lives e comunidades nos ajuda imensamente a crescer!
            </p>

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-gio-surface-elevated hover:bg-gio-surface-interactive text-gio-text-primary font-bold text-xs flex items-center justify-center gap-2 border border-gio-border transition active:scale-95 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#35D07F]" />
                  <span className="text-[#35D07F]">Link Copiado com Sucesso!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#7CA0FF]" />
                  <span>Compartilhar Link do GIO DA SORTE</span>
                </>
              )}
            </button>
          </div>

          <div className="gio-glass rounded-[24px] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-gio-border">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#7CA0FF]" />
                <h3 className="font-display font-bold text-base text-gio-text-primary">Notas de Incentivo</h3>
              </div>
              <span className="text-[10px] font-semibold text-gio-text-muted">Sessão local</span>
            </div>

            <form onSubmit={handleAddMessage} className="space-y-2">
              <label htmlFor="support-author-input" className="sr-only">
                Seu nome ou canal (opcional)
              </label>
              <input
                id="support-author-input"
                type="text"
                placeholder="Seu nome ou canal..."
                value={authorInput}
                onChange={(e) => setAuthorInput(e.target.value)}
                className="w-full min-h-[40px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-lg p-2 text-xs text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary"
              />
              <div className="flex gap-2">
                <label htmlFor="support-message-input" className="sr-only">
                  Escreva uma mensagem de incentivo
                </label>
                <input
                  id="support-message-input"
                  type="text"
                  placeholder="Escreva uma nota de incentivo (exibida apenas nesta sessão)..."
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  className="flex-1 min-h-[40px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-lg p-2 text-xs text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary"
                />
                <button
                  type="submit"
                  aria-label="Enviar mensagem de incentivo"
                  className="min-w-[40px] min-h-[40px] px-3 py-2 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs rounded-lg transition shrink-0 flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <div className="p-4 bg-gio-bg-deep border border-dashed border-gio-border rounded-xl text-center text-xs text-gio-text-secondary space-y-1">
                  <p className="font-semibold text-gio-text-primary">Nenhuma nota registrada nesta sessão.</p>
                  <p className="text-[11px] text-gio-text-muted">
                    Não exibimos depoimentos pré-preenchidos. Envie uma mensagem acima se desejar testar ou registrar uma nota local.
                  </p>
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="p-3 bg-gio-bg-deep border border-gio-border rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between text-gio-text-muted">
                      <span className="font-bold text-[#7CA0FF]">{m.name}</span>
                      <span className="text-[10px] text-gio-text-muted">{m.date}</span>
                    </div>
                    <p className="text-gio-text-secondary text-xs italic">&quot;{m.text}&quot;</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
