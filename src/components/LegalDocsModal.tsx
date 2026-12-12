import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  CreditCard,
  Cookie,
  Building2,
  SlidersHorizontal,
  AlertTriangle,
} from 'lucide-react';
import { Modal } from './ui/Modal';
import { STORAGE_INVENTORY } from '../utils/privacyConsent';

export type LegalTabId = 'privacy' | 'terms' | 'refund' | 'cookies' | 'corporate';

export interface LegalDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: LegalTabId;
  onOpenCookieSettings?: () => void;
  zIndexClass?: string;
}

const LEGAL_TABS: { id: LegalTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'privacy', label: 'Privacidade', icon: ShieldCheck },
  { id: 'terms', label: 'Termos de Uso', icon: FileText },
  { id: 'refund', label: 'Reembolso', icon: CreditCard },
  { id: 'cookies', label: 'Cookies & Dados', icon: Cookie },
  { id: 'corporate', label: 'Empresa & Licenças', icon: Building2 },
];

export const LegalDocsModal: React.FC<LegalDocsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'privacy',
  onOpenCookieSettings,
  zIndexClass,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTabId>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Central Legal, Privacidade e Transparência"
      subtitle="Documentação LGPD/GDPR, Termos de Uso, Política de Cookies, Reembolso e Licenças"
      icon={<ShieldCheck className="w-5 h-5" />}
      maxWidth="4xl"
      zIndexClass={zIndexClass}
    >
      <div className="space-y-5">
        {/* Sub-navigation tabs */}
        <div
          role="tablist"
          aria-label="Documentos legais e de privacidade"
          className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-gio-bg-deep border border-gio-border"
        >
          {LEGAL_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 gio-transition cursor-pointer ${
                  active
                    ? 'gio-btn-nav-active text-white'
                    : 'text-gio-text-secondary hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Notice about pending corporate metadata */}
        <div className="p-3.5 rounded-2xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-100 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 leading-relaxed">
            <strong className="block text-amber-200">
              Itens cadastrais marcados como [PENDENTE]
            </strong>
            <span>
              Dados empresariais formais (Razão Social, CNPJ/CPF, endereço físico e Encarregado/DPO oficial) ainda não
              estão configurados no repositório e devem ser preenchidos e revisados por assessoria jurídica antes do
              lançamento comercial em produção.
            </span>
          </div>
        </div>

        {/* TAB 1: PRIVACY POLICY */}
        {activeTab === 'privacy' && (
          <article className="space-y-4 text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
            <header className="border-b border-gio-border pb-3">
              <h4 className="font-display font-bold text-base sm:text-lg text-white">
                Política de Privacidade (LGPD — Lei nº 13.709/2018 e GDPR)
              </h4>
              <p className="text-xs text-gio-text-muted mt-1">
                Última atualização técnica: versão de preparação para lançamento · Contato inicial: gustakkg15@gmail.com
              </p>
            </header>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">1. Controlador e Encarregado pelo Tratamento (DPO)</h5>
              <p>
                <strong className="text-amber-200">[PENDENTE — Razão Social / Nome do Controlador]</strong> ·{' '}
                <strong className="text-amber-200">[PENDENTE — CNPJ ou CPF]</strong> ·{' '}
                <strong className="text-amber-200">[PENDENTE — Endereço Comercial Completo]</strong>.
              </p>
              <p>
                Canal de contato provisório do responsável técnico pelo projeto:{' '}
                <span className="font-mono text-white">gustakkg15@gmail.com</span>{' '}
                (<strong className="text-amber-200">[PENDENTE — Nome e canal dedicado de DPO]</strong>).
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">2. Dados Pessoais Tratados e Finalidades</h5>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  <strong className="text-white">Conta e Autenticação (opcional):</strong> e-mail, nome de exibição, foto
                  de perfil pública do Google (quando escolhido login Google) e identificador único (UID) via Firebase
                  Authentication para sincronização de salas na nuvem e execução autoritativa de sorteios por comentário.
                </li>
                <li>
                  <strong className="text-white">Dados de Participantes Inseridos pelo Organizador:</strong> nomes,
                  quantidades de moedas, identificadores públicos (@usuário) e textos de comentários importados manualmente
                  ou via arquivos CSV/TXT/XLSX/JSON exclusivamente para calcular bilhetes, executar o sorteio e emitir o
                  comprovante/certificado.
                </li>
                <li>
                  <strong className="text-white">Links de Publicações (Sorteio por Comentário PRO):</strong> URLs públicas
                  do TikTok ou Instagram enviadas ao backend apenas para consulta aos endpoints oficiais de oEmbed
                  permitidos.
                </li>
                <li>
                  <strong className="text-white">Segurança e Prevenção a Abuso:</strong> endereço IP tratado em memória
                  no servidor para limitação de taxa (rate limiting) e registros técnicos mínimos de erro sem exposição
                  de credenciais.
                </li>
              </ul>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">3. Bases Legais e Compartilhamento</h5>
              <p>
                O tratamento ocorre para execução do serviço solicitado pelo usuário, cumprimento de obrigações legais e
                exercício regular de direitos (auditoria de sorteios), e consentimento para preferências/histórico local
                opcional. Utilizamos infraestrutura de nuvem da <strong className="text-white">Google LLC (Firebase
                Authentication e Cloud Firestore)</strong>, sujeita a transferência internacional com cláusulas contratuais
                padrão do provedor. Não vendemos nem compartilhamos dados com corretores de anúncios.
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">4. Retenção e Direitos do Titular</h5>
              <p>
                Você pode exercer gratuitamente seus direitos de confirmação, acesso, portabilidade (exportação em JSON),
                correção, revogação de consentimento e eliminação diretamente na janela <strong className="text-white">Minha
                Conta</strong>. Registros criptográficos de auditoria de sorteios já executados podem ser mantidos pelo
                prazo necessário à integridade comprobatória dos resultados (e requerem definição jurídica final de
                retenção pelo controlador).
              </p>
            </section>
          </article>
        )}

        {/* TAB 2: TERMS OF USE */}
        {activeTab === 'terms' && (
          <article className="space-y-4 text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
            <header className="border-b border-gio-border pb-3">
              <h4 className="font-display font-bold text-base sm:text-lg text-white">
                Termos de Uso — GIO DA SORTE
              </h4>
              <p className="text-xs text-gio-text-muted mt-1">
                Regras de utilização, responsabilidade do organizador e requisitos legais.
              </p>
            </header>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">1. Objeto e Natureza da Ferramenta</h5>
              <p>
                O <strong className="text-white">GIO DA SORTE</strong> é uma ferramenta tecnológica de apoio para
                distribuição proporcional de bilhetes, gerenciamento de participantes e realização de sorteios aleatórios
                com geração criptográfica (<code className="font-mono text-white">crypto.getRandomValues</code> /{' '}
                <code className="font-mono text-white">node:crypto</code>).
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">2. Elegibilidade Etária</h5>
              <p>
                A criação de conta e a organização de campanhas são destinadas a pessoas com{' '}
                <strong className="text-white">18 anos ou mais</strong>, ou menores devidamente assistidos/autorizados por
                seus responsáveis legais conforme a legislação aplicável.
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">3. Responsabilidade Legal pelos Sorteios e Prêmios</h5>
              <p>
                O organizador que utiliza a plataforma é integralmente responsável pela veracidade das listas de
                participantes importadas, pela entrega dos prêmios anunciados, pelo respeito às políticas das plataformas
                de origem (TikTok / Instagram) e pelo cumprimento da legislação vigente aplicável a promoções comerciais
                ou sorteios (incluindo autorização prévia junto à SPA/MF ou órgãos equivalentes quando exigido por lei).
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">4. Conduta Proibida e Propriedade</h5>
              <p>
                É proibido tentar contornar controles de taxa, injetar arquivos maliciosos, fraudar bilhetes ou utilizar o
                serviço para atividades ilícitas. Foro e cláusulas contratuais definitivas:{' '}
                <strong className="text-amber-200">[PENDENTE — Razão Social, Cidade/UF do Foro e revisão jurídica]</strong>.
              </p>
            </section>
          </article>
        )}

        {/* TAB 3: REFUND POLICY */}
        {activeTab === 'refund' && (
          <article className="space-y-4 text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
            <header className="border-b border-gio-border pb-3">
              <h4 className="font-display font-bold text-base sm:text-lg text-white">
                Política de Preços, Apoio Voluntário e Reembolso
              </h4>
            </header>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">1. Situação Atual: Acesso 100% Gratuito</h5>
              <p>
                Atualmente, todas as funcionalidades ativas do <strong className="text-white">GIO DA SORTE</strong> são
                oferecidas gratuitamente, sem cobrança automática, assinatura recorrente ou gateway de checkout integrado.
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">2. Contribuições Espontâneas (Pix e PayPal)</h5>
              <p>
                Na aba <strong className="text-white">Apoiar o Projeto</strong>, o usuário pode, de forma estritamente
                voluntária, realizar uma doação espontânea via Pix ou PayPal para ajudar nos custos de servidor. Como não
                há contraprestação comercial nem desbloqueio de plano pago, contribuições voluntárias não constituem
                compra de assinatura. Em caso de erro operacional ou envio duplicado acidental, entre em contato em até 7
                dias corridos pelo e-mail <span className="font-mono text-white">gustakkg15@gmail.com</span> informando o
                comprovante da transação para análise e estorno.
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">3. Planos Comerciais Futuros</h5>
              <p>
                Caso planos pagos ou assinaturas recorrentes sejam ativados em versões futuras, aplica-se o prazo legal
                de arrependimento de 7 dias previsto no art. 49 do Código de Defesa do Consumidor (Brasil) ou regras
                equivalentes aplicáveis, com detalhamento antes da contratação:{' '}
                <strong className="text-amber-200">[PENDENTE — CNPJ e fluxo oficial de reembolso caso planos pagos sejam lançados]</strong>.
              </p>
            </section>
          </article>
        )}

        {/* TAB 4: COOKIES & STORAGE INVENTORY */}
        {activeTab === 'cookies' && (
          <div className="space-y-4 text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gio-border pb-3">
              <div>
                <h4 className="font-display font-bold text-base sm:text-lg text-white">
                  Política de Cookies e Armazenamento Local
                </h4>
                <p className="text-xs text-gio-text-muted mt-0.5">
                  Inventário transparente de todas as chaves gravadas no navegador (não utilizamos cookies de rastreamento ou publicidade).
                </p>
              </div>
              {onOpenCookieSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCookieSettings();
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-gio-primary hover:bg-gio-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Personalizar Preferências</span>
                </button>
              )}
            </header>

            <div className="overflow-x-auto rounded-2xl border border-gio-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-gio-bg-deep text-gio-text-primary border-b border-gio-border">
                  <tr>
                    <th className="px-3 py-2.5 font-bold">Chave / Mecanismo</th>
                    <th className="px-3 py-2.5 font-bold">Categoria</th>
                    <th className="px-3 py-2.5 font-bold">Finalidade</th>
                    <th className="px-3 py-2.5 font-bold">Retenção</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gio-border/70">
                  {STORAGE_INVENTORY.map((item) => (
                    <tr key={item.key} className="bg-gio-surface/50">
                      <td className="px-3 py-2.5 align-top">
                        <code className="font-mono text-[#7CA0FF] font-semibold block break-all">{item.key}</code>
                        <span className="text-[11px] text-gio-text-muted">{item.mechanism}</span>
                      </td>
                      <td className="px-3 py-2.5 align-top whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            item.category === 'Estritamente necessário'
                              ? 'bg-[#018D3E]/20 text-[#35D07F] border border-[#35D07F]/40'
                              : 'bg-[#0131CD]/20 text-[#93B4FF] border border-[#7CA0FF]/40'
                          }`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-top text-gio-text-secondary">{item.purpose}</td>
                      <td className="px-3 py-2.5 align-top text-gio-text-muted">{item.retention}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: CORPORATE INFO, AGE, OPT-OUT & LICENSES */}
        {activeTab === 'corporate' && (
          <article className="space-y-4 text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
            <header className="border-b border-gio-border pb-3">
              <h4 className="font-display font-bold text-base sm:text-lg text-white">
                Dados Empresariais, Comunicações e Licenças
              </h4>
            </header>

            <section className="p-4 rounded-2xl bg-gio-bg-deep border border-gio-border space-y-2">
              <h5 className="font-bold text-white">1. Dados Legais Obrigatórios (Pendentes antes de Produção)</h5>
              <ul className="space-y-1 text-xs">
                <li>
                  <strong className="text-white">Razão Social / Titular:</strong>{' '}
                  <span className="text-amber-300 font-semibold">[PENDENTE — Preencher dado oficial]</span>
                </li>
                <li>
                  <strong className="text-white">CNPJ / CPF:</strong>{' '}
                  <span className="text-amber-300 font-semibold">[PENDENTE — Preencher registro fiscal]</span>
                </li>
                <li>
                  <strong className="text-white">Endereço Físico / Sede:</strong>{' '}
                  <span className="text-amber-300 font-semibold">[PENDENTE — Preencher endereço completo]</span>
                </li>
                <li>
                  <strong className="text-white">E-mail de Contato Técnico:</strong>{' '}
                  <span className="font-mono text-white">gustakkg15@gmail.com</span>{' '}
                  <span className="text-amber-300">([PENDENTE — E-mail institucional / DPO])</span>
                </li>
              </ul>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">2. Comunicações e Ausência de Marketing Automático</h5>
              <p>
                O GIO DA SORTE <strong className="text-white">não envia boletins promocionais, spam ou e-mails de
                marketing</strong>. Os únicos e-mails disparados pela plataforma são transacionais (verificação de conta e
                redefinição de senha via Firebase Authentication), solicitados diretamente pelo usuário. Caso deseje
                encerrar o vínculo de conta, utilize a opção de exclusão permanente em <strong className="text-white">Minha
                Conta &gt; Segurança</strong>.
              </p>
            </section>

            <section className="space-y-1.5">
              <h5 className="font-bold text-white">3. Licenças de Software e Fontes</h5>
              <p>
                Todas as dependências de runtime e desenvolvimento verificadas neste projeto utilizam licenças
                permissivas de código aberto (predominantemente <strong className="text-white">MIT, Apache-2.0, BSD-3-Clause,
                ISC e MPL-2.0</strong>), incluindo React, Vite, Express, Tailwind CSS, Lucide Icons, Canvas Confetti,
                jsPDF, read-excel-file e write-excel-file (MIT) e Firebase Web SDK. Tipografias carregadas via Google
                Fonts (Outfit, Plus Jakarta Sans, JetBrains Mono) sob licença SIL Open Font License (OFL).
              </p>
            </section>
          </article>
        )}
      </div>
    </Modal>
  );
};
