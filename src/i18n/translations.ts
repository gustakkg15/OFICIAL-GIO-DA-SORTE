export type AppLocale = 'pt-BR' | 'en-US' | 'es-ES';

export interface LocaleOption {
  code: AppLocale;
  shortCode: string;
  label: string;
  nativeName: string;
  region: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  {
    code: 'pt-BR',
    shortCode: 'PT',
    label: 'Português (Brasil)',
    nativeName: 'Português (Brasil)',
    region: 'BR',
  },
  {
    code: 'en-US',
    shortCode: 'EN',
    label: 'English',
    nativeName: 'English (US)',
    region: 'US',
  },
  {
    code: 'es-ES',
    shortCode: 'ES',
    label: 'Español',
    nativeName: 'Español',
    region: 'ES',
  },
];

export const DEFAULT_LOCALE: AppLocale = 'pt-BR';

export interface TranslationDictionary {
  common: {
    brandSubtitle: string;
    organizerFallback: string;
    cloudAccount: string;
    cloudActive: string;
    localMode: string;
    savedInBrowser: string;
    savingChanges: string;
    offline: string;
    synced: string;
    syncError: string;
    install: string;
    searchPlaceholder: string;
    searchAria: string;
    soundOn: string;
    soundOff: string;
    close: string;
    cancel: string;
    save: string;
    copied: string;
    copy: string;
    active: string;
    language: string;
    languageDescription: string;
  };
  nav: {
    dashboard: string;
    raffles: string;
    participants: string;
    tickets: string;
    chances: string;
    results: string;
    comments: string;
    stageAndLives: string;
    presentationMode: string;
    obsOverlay: string;
    prizePodium: string;
    printTickets: string;
    howItWorks: string;
    manageAccount: string;
    connectCloud: string;
    needHelp: string;
    supportAndHelp: string;
    home: string;
    account: string;
    signOut: string;
    publicCode: string;
    collapseSidebar: string;
    expandSidebar: string;
    greetingPrefix: string;
    dashboardSubtitle: string;
    sectionSubtitle: string;
    tabTitles: {
      draw: string;
      search: string;
      stats: string;
      history: string;
      commentPro: string;
      help: string;
      support: string;
    };
  };
  hero: {
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    newRaffle: string;
    singleTables: string;
    multiMode: string;
    officialStage: string;
    officialStageDesc: string;
    capCsprng: string;
    capRealtime: string;
    capBroadcast: string;
    capCloud: string;
    bigScreen: string;
  };
  draw: {
    prizeInPlay: string;
    photoActive: string;
    noPhoto: string;
    prizeWithPhotoHint: string;
    prizeNoPhotoHint: string;
    configPrizeAndImage: string;
    rulesAndBackup: string;
    blueTicket: string;
    fortuneWheel: string;
    battleRoyale: string;
    elimination: string;
    drawNow: string;
    drawingNumber: string;
    drawingShort: string;
    prizePodiumBtn: string;
    auditBtn: string;
    generateVictoryCard: string;
    excludeWinnersLabel: string;
    clearParticipantsOnFinishLabel: string;
    clearParticipantsOnFinishHint: string;
    roundPrizeLabel: string;
    roundPrizePlaceholder: string;
    changePhoto: string;
    addPhoto: string;
    previousWinners: string;
    drawnSingular: string;
    drawnPlural: string;
    clearHistory: string;
    confirmClear: string;
    yesClear: string;
    standardDraw: string;
    officialTicketSeries: string;
    seriesPrefix: string;
    drawingTicketHeading: string;
    winningNumberHeading: string;
    luckyNumberHeading: string;
    spinningDrum: string;
    confirmedWinner: string;
    readyToDraw: string;
    winningTicketAmong: string;
    ticketsCompetingInRoom: string;
    readyForDrawPrefix: string;
    readyForDrawSuffix: string;
    addParticipantsPrompt: string;
    useDrum: string;
    wheelShort: string;
    cardShort: string;
  };
  overlay: {
    officialDrawInProgress: string;
    lockingWinner: string;
    resultConfirmed: string;
    officialPrizeFallback: string;
    ticketCompetingSingular: string;
    ticketCompetingPlural: string;
    ticketLabel: string;
    phaseSpinning: string;
    phaseSlowing: string;
    phaseLocking: string;
    candidateScanning: string;
    winningTicketLabel: string;
    confirmedWinnerBadge: string;
    pdfCertificate: string;
    victoryCard: string;
    moreConfetti: string;
    continueRaffle: string;
    closeAria: string;
    cryptographicSeal: string;
  };
  certificate: {
    modalTitle: string;
    modalSubtitle: string;
    themeDark: string;
    themeRoyalGold: string;
    themeLight: string;
    formatMeta: string;
    downloadPdf: string;
    downloadedPdf: string;
    copyData: string;
    copiedData: string;
    registeredDataTitle: string;
    registeredDataDesc: string;
    winnerLabel: string;
    drawnTicketLabel: string;
    prizeLabel: string;
    timestampLabel: string;
    utcRefLabel: string;
    raffleNameField: string;
    raffleNamePlaceholder: string;
    organizerField: string;
    organizerPlaceholder: string;
    noteField: string;
    restoreDefaults: string;
    // PDF & Preview Document Texts
    docEyebrow: string;
    docTitle: string;
    docRaffleHeld: string;
    docCertifiesIntro: string;
    docDefaultNote: string;
    docWinningTicket: string;
    docRoomPrefix: string;
    docPrizeWon: string;
    docDateTime: string;
    docOrganizerSign: string;
    docVerificationCode: string;
    docAuditSeal: string;
    docRulePrefix: string;
    docCoinsPerTicket: string;
    docIssuedAt: string;
    docDefaultRaffleName: string;
    docDefaultPrize: string;
    docDefaultWinner: string;
    docFilePrefix: string;
  };
  profile: {
    modalTitleLoggedIn: string;
    modalSubtitleLoggedIn: string;
    modalTitleLogin: string;
    modalTitleRegister: string;
    modalTitleForgot: string;
    modalSubtitleGuest: string;
    tabOverview: string;
    tabPreferences: string;
    tabSecurity: string;
    tabAuth: string;
    memberSince: string;
    lastAccess: string;
    emailVerified: string;
    verifyEmail: string;
    editProfileName: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    organizerBrandLabel: string;
    organizerBrandPlaceholder: string;
    saveProfileBtn: string;
    profileUpdatedSuccess: string;
    profileUpdateError: string;
    statParticipants: string;
    statCoins: string;
    statWinners: string;
    statSync: string;
    cloudSyncTitle: string;
    cloudSyncDesc: string;
    saveToCloud: string;
    reloadFromCloud: string;
    accountIdLabel: string;
    authProviderLabel: string;
    providerGoogle: string;
    providerEmail: string;
    prefLanguageTitle: string;
    prefLanguageDesc: string;
    prefAudioTitle: string;
    prefAudioDesc: string;
    prefAudioEnabled: string;
    prefAudioMuted: string;
    prefDrawSpeedTitle: string;
    prefDrawSpeedDesc: string;
    speedFast: string;
    speedStandard: string;
    speedSuspense: string;
    prefDrawModeTitle: string;
    prefDrawModeDesc: string;
    securityPasswordTitle: string;
    securityPasswordBtn: string;
    securityPasswordHeading: string;
    currentPasswordLabel: string;
    currentPasswordPlaceholder: string;
    newPasswordLabel: string;
    newPasswordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    confirmUpdatePassword: string;
    signOutSectionTitle: string;
    signOutSectionDesc: string;
    signOutBtn: string;
    logoutConfirmTitle: string;
    retrySyncAndSignOut: string;
    syncNowAndSignOut: string;
    cancelSignOut: string;
    forceSignOut: string;
    loginTab: string;
    registerTab: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPasswordLink: string;
    loginWithEmail: string;
    loggingIn: string;
    nameOrChannelOptional: string;
    minCharsHint: string;
    passphraseHint: string;
    createSecureAccount: string;
    registering: string;
    forgotHint: string;
    registeredEmailLabel: string;
    sendRecoveryLink: string;
    sending: string;
    backToLogin: string;
    orConnectWith: string;
    continueWithGoogle: string;
    firebaseSecurityNote: string;
    localWorkspaceSummary: string;
    authWelcomeHeading: string;
    authWelcomeSubtext: string;
    authEmailHeading: string;
    authEmailSubtext: string;
    authRegisterHeading: string;
    authRegisterSubtext: string;
    authForgotHeading: string;
    authForgotSubtext: string;
    lastUsedLabel: string;
    orDivider: string;
    continueWithEmail: string;
    backToMethods: string;
    noAccountPrompt: string;
    createAccountAction: string;
    hasAccountPrompt: string;
    signInAction: string;
    preferGooglePrompt: string;
    legalNoticePrefix: string;
    legalNoticeAnd: string;
    termsLabel: string;
    privacyLabel: string;
    registerConsentPrefix: string;
    registerConsentSuffix: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    throttleWaitPrefix: string;
    throttleWaitSuffix: string;
    guestPreferencesBtn: string;
    connectingGoogle: string;
  };
  participantsSection: {
    title: string;
    subtitle: string;
    addParticipant: string;
    namePlaceholder: string;
    coinsLabel: string;
    addBtn: string;
    importCsv: string;
    generateTest: string;
    clearAll: string;
    searchPlaceholder: string;
    totalParticipants: string;
    totalCoins: string;
    emptyList: string;
  };
  multiRaffle: {
    title: string;
    subtitle: string;
    addNewRoom: string;
    activeRoom: string;
    participantCount: string;
    manageRoom: string;
    deleteRoom: string;
  };
  settingsModal: {
    title: string;
    subtitle: string;
    identityTab: string;
    rulesTab: string;
    backupTab: string;
  };
  summaryStrip: {
    prizeInPlay: string;
    addPhoto: string;
    generateNewHash: string;
    participantsCount: string;
    eligibleTickets: string;
    coinsPerTicket: string;
    winnersCount: string;
    changePrize: string;
    prizePhoto: string;
    queue: string;
    bigScreen: string;
    obs: string;
    rules: string;
    ticketsProgress: string;
  };
  participantManager: {
    addParticipantTitle: string;
    testBtn: string;
    bulkBtn: string;
    closeList: string;
    csvBtn: string;
    closeCsv: string;
    importFileBtn: string;
    nameLabel: string;
    coinsLabel: string;
    addBtn: string;
    bulkTitle: string;
    bulkHint: string;
    clearBtn: string;
    processBtn: string;
    csvTitle: string;
    csvDesc: string;
    downloadSampleCsv: string;
    nameColumn: string;
    coinsColumn: string;
    headerCheckbox: string;
    validBadge: string;
    estTickets: string;
    ignoredBadge: string;
    replaceCheckbox: string;
    importCountBtn: string;
    capacityExceededAlert: string;
    sampleDataAlert: string;
    participantsHeader: string;
    filterPlaceholder: string;
    sortTicketsDesc: string;
    sortCoinsDesc: string;
    sortNameAsc: string;
    sortRecent: string;
    emptyParticipants: string;
    alreadyWonBadge: string;
    missingCoins: string;
    ticketSingular: string;
    ticketPlural: string;
  };
  ticketSearch: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchBtn: string;
    resultFound: string;
    resultNotFound: string;
    ticketNumberLabel: string;
    ownerLabel: string;
    roomLabel: string;
  };
  statsProbabilities: {
    title: string;
    subtitle: string;
    totalPool: string;
    chanceLabel: string;
    ticketsHeader: string;
  };
  drawHistory: {
    title: string;
    subtitle: string;
    emptyHistory: string;
    drawnAtLabel: string;
    certificateBtn: string;
    victoryCardBtn: string;
  };
  howItWorks: {
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
  };
  supportTab: {
    title: string;
    subtitle: string;
    pixTitle: string;
    pixDesc: string;
    copyPixKey: string;
  };
  cookieBanner: {
    message: string;
    acceptAll: string;
    customize: string;
    privacyPolicy: string;
  };
}

export const TRANSLATIONS: Record<AppLocale, TranslationDictionary> = {
  'pt-BR': {
    common: {
      brandSubtitle: 'Mesa de Sorteios ao Vivo',
      organizerFallback: 'Organizador',
      cloudAccount: 'Conta Nuvem',
      cloudActive: 'Nuvem Ativa',
      localMode: 'Modo Local',
      savedInBrowser: 'Salvo no navegador',
      savingChanges: 'Salvando alterações...',
      offline: 'Sem conexão',
      synced: 'Sincronizado',
      syncError: 'Erro de sincronização',
      install: 'Instalar',
      searchPlaceholder: 'Buscar sorteios, participantes ou códigos...',
      searchAria: 'Buscar sorteios, participantes ou códigos',
      soundOn: 'Som ativado',
      soundOff: 'Som silenciado',
      close: 'Fechar',
      cancel: 'Cancelar',
      save: 'Salvar',
      copied: 'Copiado!',
      copy: 'Copiar',
      active: 'Ativo',
      language: 'Idioma',
      languageDescription: 'Escolha o idioma da interface e dos certificados PDF.',
    },
    nav: {
      dashboard: 'Dashboard',
      raffles: 'Sorteios',
      participants: 'Participantes',
      tickets: 'Bilhetes',
      chances: 'Chances',
      results: 'Resultados',
      comments: 'Comentários',
      stageAndLives: 'Palco & Lives',
      presentationMode: 'Modo Telão',
      obsOverlay: 'OBS Overlay',
      prizePodium: 'Pódio e Prêmios',
      printTickets: 'Imprimir Bilhetes',
      howItWorks: 'Como Funciona',
      manageAccount: 'Gerenciar Conta',
      connectCloud: 'Conectar na Nuvem',
      needHelp: 'Precisa de ajuda?',
      supportAndHelp: 'Apoiar e Central',
      home: 'Início',
      account: 'Conta',
      signOut: 'Sair',
      publicCode: 'Código Público',
      collapseSidebar: 'Recolher menu lateral',
      expandSidebar: 'Expandir menu lateral',
      greetingPrefix: 'Olá',
      dashboardSubtitle: 'Aqui está o resumo da sua plataforma de sorteios.',
      sectionSubtitle: 'Plataforma oficial GIO DA SORTE',
      tabTitles: {
        draw: 'Mesa de Sorteio',
        search: 'Buscar Bilhetes',
        stats: 'Chances & Estatísticas',
        history: 'Resultados & Histórico',
        commentPro: 'Sorteio por Comentários',
        help: 'Como Funciona',
        support: 'Apoiar o Projeto',
      },
    },
    hero: {
      titlePrefix: 'Mesa de ',
      titleHighlight: 'Sorteio',
      subtitle: 'Crie, gerencie e realize seus sorteios com segurança, transparência e em tempo real.',
      newRaffle: 'Novo Sorteio',
      singleTables: 'Mesas de Sorteio',
      multiMode: 'Modo Múltiplos',
      officialStage: 'Palco Oficial',
      officialStageDesc: 'Recursos oficiais prontos para sua transmissão ao vivo.',
      capCsprng: 'Sorteios CSPRNG auditáveis',
      capRealtime: 'Roleta & Globo em tempo real',
      capBroadcast: 'Modo Telão & OBS Overlay',
      capCloud: 'Salas simultâneas & Nuvem',
      bigScreen: 'Telão',
    },
    draw: {
      prizeInPlay: 'Prêmio em Disputa',
      photoActive: 'Foto Ativa',
      noPhoto: 'Sem Foto',
      prizeWithPhotoHint: 'A imagem será exibida no telão, bilhete e certificado!',
      prizeNoPhotoHint: 'Adicione uma foto do prêmio para animar os participantes!',
      configPrizeAndImage: 'Configurar Prêmio & Imagem',
      rulesAndBackup: 'Regras & Backup da Série',
      blueTicket: 'Bilhete Azul',
      fortuneWheel: 'Roleta da Fortuna',
      battleRoyale: 'Modo Battle Royale',
      elimination: 'Eliminatória',
      drawNow: 'Sortear Agora',
      drawingNumber: 'Sorteando Número...',
      drawingShort: 'Sorteando...',
      prizePodiumBtn: 'Pódio & Prêmios',
      auditBtn: 'Auditoria (10k)',
      generateVictoryCard: 'Gerar Card de Vitória',
      excludeWinnersLabel: 'Quem já ganhou não concorre de novo',
      clearParticipantsOnFinishLabel: 'Limpar participantes automaticamente após concluir um sorteio',
      clearParticipantsOnFinishHint: 'Esvazia a lista de participantes após revelar o ganhador (mantém o histórico de vencedores).',
      roundPrizeLabel: 'Prêmio desta rodada:',
      roundPrizePlaceholder: 'Ex.: Smartphone, Pix R$ 100, Fone...',
      changePhoto: 'Trocar Foto',
      addPhoto: '+ Foto',
      previousWinners: 'Ganhadores Anteriores',
      drawnSingular: 'sorteado',
      drawnPlural: 'sorteados',
      clearHistory: 'Limpar histórico',
      confirmClear: 'Tem certeza?',
      yesClear: 'Sim, Limpar',
      standardDraw: 'Sorteio padrão',
      officialTicketSeries: 'Bilhete Oficial · GIO DA SORTE',
      seriesPrefix: 'SÉRIE',
      drawingTicketHeading: 'Sorteando Bilhete...',
      winningNumberHeading: 'Número Premiado',
      luckyNumberHeading: 'Número da Sorte',
      spinningDrum: 'Girando o globo da sorte...',
      confirmedWinner: 'Ganhador Confirmado',
      readyToDraw: 'Pronto para Sortear',
      winningTicketAmong: 'Bilhete premiado entre',
      ticketsCompetingInRoom: 'bilhetes concorrendo nesta mesa',
      readyForDrawPrefix: 'Pronto para o sorteio!',
      readyForDrawSuffix: 'bilhetes estão concorrendo.',
      addParticipantsPrompt: 'Cadastre participantes e adicione moedas para começar.',
      useDrum: 'Usar Globo',
      wheelShort: 'Roleta',
      cardShort: 'Card',
    },
    overlay: {
      officialDrawInProgress: 'Sorteio Oficial em Andamento',
      lockingWinner: 'Momento Decisivo · Travando Bilhete',
      resultConfirmed: 'Resultado Oficial Confirmado',
      officialPrizeFallback: 'Prêmio Oficial',
      ticketCompetingSingular: 'bilhete concorrendo',
      ticketCompetingPlural: 'bilhetes concorrendo',
      ticketLabel: 'Bilhete',
      phaseSpinning: 'Embaralhando bilhetes no globo criptográfico...',
      phaseSlowing: 'Reduzindo velocidade do globo...',
      phaseLocking: 'Quase lá! Revelando o número premiado...',
      candidateScanning: 'Participante no foco',
      winningTicketLabel: 'Bilhete Premiado',
      confirmedWinnerBadge: 'Ganhador Confirmado',
      pdfCertificate: 'Certificado PDF',
      victoryCard: 'Card de Vitória',
      moreConfetti: 'Mais Confetes',
      continueRaffle: 'Continuar no Sorteio',
      closeAria: 'Fechar animação do sorteio',
      cryptographicSeal: 'Seleção auditável CSPRNG',
    },
    certificate: {
      modalTitle: 'Certificado Oficial em PDF',
      modalSubtitle: 'Pré-visualize, personalize o tema e baixe o certificado vetorial A4 paisagem para o ganhador',
      themeDark: 'Moderno',
      themeRoyalGold: 'Luxo',
      themeLight: 'Clássico',
      formatMeta: 'A4 Paisagem · 297 × 210 mm · Vetorial PDF',
      downloadPdf: 'Baixar Certificado PDF',
      downloadedPdf: 'Certificado PDF Baixado!',
      copyData: 'Copiar Dados do Certificado',
      copiedData: 'Dados Copiados!',
      registeredDataTitle: 'Dados Registrados no Documento',
      registeredDataDesc: 'Os campos abaixo são preenchidos automaticamente com o sorteio oficial e podem ser ajustados antes de gerar o PDF.',
      winnerLabel: 'Ganhador(a)',
      drawnTicketLabel: 'Bilhete Sorteado',
      prizeLabel: 'Prêmio',
      timestampLabel: 'Carimbo de Tempo',
      utcRefLabel: 'Referência UTC',
      raffleNameField: 'Nome do Sorteio',
      raffleNamePlaceholder: 'Ex: Grande Sorteio de Live',
      organizerField: 'Organizador / Assinatura',
      organizerPlaceholder: 'Nome do canal ou organizador',
      noteField: 'Texto de Certificação',
      restoreDefaults: 'Restaurar padrão',
      docEyebrow: 'GIO DA SORTE  ·  PLATAFORMA OFICIAL DE SORTEIOS',
      docTitle: 'CERTIFICADO OFICIAL DE PREMIAÇÃO',
      docRaffleHeld: 'SORTEIO REALIZADO',
      docCertifiesIntro: 'Este documento confirma e certifica que o(a) vencedor(a) oficial é:',
      docDefaultNote:
        'Certificamos que o participante acima foi contemplado em sorteio proporcional com seleção criptográfica auditável.',
      docWinningTicket: 'BILHETE PREMIADO',
      docRoomPrefix: 'SALA',
      docPrizeWon: 'PRÊMIO CONQUISTADO',
      docDateTime: 'DATA E HORA DO SORTEIO',
      docOrganizerSign: 'ORGANIZADOR / RESPONSÁVEL',
      docVerificationCode: 'CÓDIGO DE VERIFICAÇÃO',
      docAuditSeal: 'SELO OFICIAL AUDITADO',
      docRulePrefix: 'Regra',
      docCoinsPerTicket: 'moedas/bilhete',
      docIssuedAt: 'Emitido em',
      docDefaultRaffleName: 'Sorteio Oficial GIO DA SORTE',
      docDefaultPrize: 'Prêmio Oficial',
      docDefaultWinner: 'Participante Premiado',
      docFilePrefix: 'certificado-gio-da-sorte',
    },
    profile: {
      modalTitleLoggedIn: 'Espaço do Perfil',
      modalSubtitleLoggedIn: 'Identidade, preferências, idioma e nuvem sincronizada',
      modalTitleLogin: 'Entrar no GIO DA SORTE',
      modalTitleRegister: 'Criar Nova Conta',
      modalTitleForgot: 'Recuperação de Acesso',
      modalSubtitleGuest: 'Acesso protegido, nuvem e preferências de idioma',
      tabOverview: 'Perfil & Conta',
      tabPreferences: 'Preferências & Idioma',
      tabSecurity: 'Segurança',
      tabAuth: 'Acesso à Conta',
      memberSince: 'Membro desde',
      lastAccess: 'Último acesso',
      emailVerified: 'E-mail Verificado',
      verifyEmail: 'Verificar E-mail',
      editProfileName: 'Identidade Pública do Sorteador',
      displayNameLabel: 'Nome de Exibição',
      displayNamePlaceholder: 'Seu nome ou canal',
      organizerBrandLabel: 'Assinatura nos Certificados & Telão',
      organizerBrandPlaceholder: 'Ex: Principessa',
      saveProfileBtn: 'Salvar Alterações do Perfil',
      profileUpdatedSuccess: 'Perfil atualizado com sucesso!',
      profileUpdateError: 'Não foi possível atualizar o perfil agora.',
      statParticipants: 'Participantes',
      statCoins: 'Moedas na Mesa',
      statWinners: 'Ganhadores',
      statSync: 'Armazenamento',
      cloudSyncTitle: 'Sincronização Segura em Nuvem',
      cloudSyncDesc: 'Seus participantes, salas e regras ficam protegidos com acesso exclusivo para sua conta.',
      saveToCloud: 'Salvar na Nuvem',
      reloadFromCloud: 'Recarregar da Nuvem',
      accountIdLabel: 'ID da Conta (UID)',
      authProviderLabel: 'Provedor de Acesso',
      providerGoogle: 'Google OAuth',
      providerEmail: 'E-mail e Senha',
      prefLanguageTitle: 'Idioma da Plataforma',
      prefLanguageDesc: 'Altere o idioma da interface, alertas de sorteio e certificados PDF.',
      prefAudioTitle: 'Efeitos Sonoros & Fanfarra',
      prefAudioDesc: 'Ativa tiques de suspense durante o giro e fanfarra na revelação do ganhador.',
      prefAudioEnabled: 'Áudio Ativado',
      prefAudioMuted: 'Áudio Silenciado',
      prefDrawSpeedTitle: 'Duração da Animação de Sorteio',
      prefDrawSpeedDesc: 'Controle o ritmo de suspense do globo ao vivo.',
      speedFast: 'Ágil (1,5s)',
      speedStandard: 'Padrão (3s)',
      speedSuspense: 'Suspense (5s)',
      prefDrawModeTitle: 'Modo Visual Padrão da Mesa',
      prefDrawModeDesc: 'Escolha entre o Globo/Bilhete Azul ou a Roleta da Fortuna.',
      securityPasswordTitle: 'Credenciais de Acesso',
      securityPasswordBtn: 'Alterar Senha de Acesso (Verificação em 2 Etapas)',
      securityPasswordHeading: 'Alterar Senha (Requer Senha Atual)',
      currentPasswordLabel: 'Senha Atual (Verificação de Segurança)',
      currentPasswordPlaceholder: 'Sua senha atual',
      newPasswordLabel: 'Nova Senha ou Frase-Senha (Mín. 8 caracteres)',
      newPasswordPlaceholder: 'Nova senha ou frase longa',
      confirmPasswordLabel: 'Confirmar Nova Senha',
      confirmPasswordPlaceholder: 'Repita a nova senha',
      confirmUpdatePassword: 'Confirmar e Atualizar Senha',
      signOutSectionTitle: 'Sessão neste Dispositivo',
      signOutSectionDesc: 'Ao desconectar, seus dados permanecem seguros na nuvem e a sessão local é encerrada.',
      signOutBtn: 'Sair da Conta com Segurança',
      logoutConfirmTitle: 'Confirmação de Saída — Sincronização Pendente',
      retrySyncAndSignOut: 'Tentar sincronizar e sair',
      syncNowAndSignOut: 'Sincronizar agora e sair',
      cancelSignOut: 'Cancelar logout',
      forceSignOut: 'Sair mesmo assim, descartando dados não sincronizados',
      loginTab: 'Entrar',
      registerTab: 'Criar Conta',
      emailLabel: 'E-mail',
      passwordLabel: 'Senha ou Frase-Senha',
      forgotPasswordLink: 'Esqueceu a senha?',
      loginWithEmail: 'Entrar com E-mail',
      loggingIn: 'Entrando...',
      nameOrChannelOptional: 'Nome ou Canal (Opcional)',
      minCharsHint: 'Senha ou Frase-Senha (Mínimo 8 caracteres)',
      passphraseHint: 'Você pode usar frases longas com espaços, letras e palavras.',
      createSecureAccount: 'Criar Conta Segura',
      registering: 'Cadastrando...',
      forgotHint: 'Digite seu e-mail abaixo. Se houver uma conta registrada, enviaremos um link seguro para redefinir sua senha.',
      registeredEmailLabel: 'E-mail Cadastrado',
      sendRecoveryLink: 'Enviar Link de Recuperação',
      sending: 'Enviando...',
      backToLogin: 'Voltar para tela de login',
      orConnectWith: 'ou conecte com',
      continueWithGoogle: 'Continuar com Google',
      firebaseSecurityNote: 'Autenticação protegida por Google Firebase',
      localWorkspaceSummary: 'Resumo da Sessão Local',
      authWelcomeHeading: 'Bem-vindo de volta',
      authWelcomeSubtext: 'Acesse sua conta para sincronizar sorteios, salas e certificados em nuvem.',
      authEmailHeading: 'Entrar com e-mail',
      authEmailSubtext: 'Informe seu e-mail e senha para acessar sua conta GIO DA SORTE.',
      authRegisterHeading: 'Criar sua conta',
      authRegisterSubtext: 'Comece gratuitamente e mantenha seus sorteios protegidos na nuvem.',
      authForgotHeading: 'Recuperar acesso',
      authForgotSubtext: 'Enviaremos um link seguro para você redefinir sua senha.',
      lastUsedLabel: 'Último utilizado',
      orDivider: 'ou',
      continueWithEmail: 'Entrar com e-mail',
      backToMethods: 'Outras opções de acesso',
      noAccountPrompt: 'Ainda não tem uma conta?',
      createAccountAction: 'Criar conta',
      hasAccountPrompt: 'Já possui uma conta?',
      signInAction: 'Entrar',
      preferGooglePrompt: 'Prefere acesso instantâneo?',
      legalNoticePrefix: 'Ao continuar, você concorda com nossos',
      legalNoticeAnd: 'e',
      termsLabel: 'Termos de Uso',
      privacyLabel: 'Política de Privacidade',
      registerConsentPrefix: 'Declaro ter 18 anos ou mais (ou autorização legal) e concordo com os',
      registerConsentSuffix: 'Seu e-mail é usado exclusivamente para acesso e segurança da conta.',
      showPasswordAria: 'Mostrar senha',
      hidePasswordAria: 'Ocultar senha',
      throttleWaitPrefix: 'Aguarde',
      throttleWaitSuffix: 'antes de tentar novamente.',
      guestPreferencesBtn: 'Preferências',
      connectingGoogle: 'Conectando com Google...',
    },
    participantsSection: {
      title: 'Gerenciamento de Participantes',
      subtitle: 'Adicione participantes, ajuste moedas e importe em massa por CSV.',
      addParticipant: 'Adicionar Participante',
      namePlaceholder: 'Nome do participante (ex.: João Silva)',
      coinsLabel: 'Moedas',
      addBtn: 'Adicionar',
      importCsv: 'Importar CSV / Excel',
      generateTest: 'Gerar Testes',
      clearAll: 'Limpar Todos',
      searchPlaceholder: 'Filtrar participantes...',
      totalParticipants: 'participantes cadastrados',
      totalCoins: 'moedas no total',
      emptyList: 'Nenhum participante cadastrado nesta mesa.',
    },
    multiRaffle: {
      title: 'Salas Simultâneas',
      subtitle: 'Opere múltiplos sorteios em paralelo com identidades e prêmios independentes.',
      addNewRoom: 'Novo Sorteio / Sala',
      activeRoom: 'Sala Ativa',
      participantCount: 'participantes',
      manageRoom: 'Gerenciar Sala',
      deleteRoom: 'Excluir Sala',
    },
    settingsModal: {
      title: 'Configurações & Regras da Série',
      subtitle: 'Personalize taxa de bilhetes, modo de sorteio, sons e identidade da sala.',
      identityTab: 'Identidade & Sorteio',
      rulesTab: 'Regras da Série',
      backupTab: 'Backup & Restauração',
    },
    summaryStrip: {
      prizeInPlay: 'Prêmio em disputa',
      addPhoto: 'Add foto',
      generateNewHash: 'Gerar Novo',
      participantsCount: 'participante',
      eligibleTickets: 'bilhetes elegíveis',
      coinsPerTicket: 'moedas/bilhete',
      winnersCount: 'ganhadores',
      changePrize: 'Alterar Prêmio',
      prizePhoto: 'Foto do Prêmio',
      queue: 'Fila',
      bigScreen: 'Telão',
      obs: 'OBS',
      rules: 'Regras',
      ticketsProgress: 'bilhetes',
    },
    participantManager: {
      addParticipantTitle: 'Adicionar Participante',
      testBtn: 'Teste',
      bulkBtn: 'Colar Lista',
      closeList: 'Fechar Lista',
      csvBtn: 'CSV',
      closeCsv: 'Fechar CSV',
      importFileBtn: 'Importar Arquivo',
      nameLabel: 'Nome da pessoa',
      coinsLabel: 'Moedas acumuladas',
      addBtn: 'Adicionar',
      bulkTitle: 'Colar Lista de Participantes',
      bulkHint: 'Formato: Nome 200 (um por linha)',
      clearBtn: 'Limpar',
      processBtn: 'Processar e Adicionar',
      csvTitle: 'Importar Participantes via CSV',
      csvDesc: 'Envie um arquivo .csv com colunas de nome e moedas.',
      downloadSampleCsv: 'Baixar modelo .CSV',
      nameColumn: 'Coluna de Nome',
      coinsColumn: 'Coluna de Moedas',
      headerCheckbox: 'Primeira linha é cabeçalho',
      validBadge: 'Válidos',
      estTickets: 'Bilhetes Est.',
      ignoredBadge: 'Ignoradas',
      replaceCheckbox: 'Substituir a lista existente (apagar os atuais)',
      importCountBtn: 'Importar Participantes',
      capacityExceededAlert: 'Capacidade de bilhetes esgotada!',
      sampleDataAlert: 'Lista de exemplo demonstrativa carregada',
      participantsHeader: 'Participantes',
      filterPlaceholder: 'Filtrar nome...',
      sortTicketsDesc: 'Mais bilhetes',
      sortCoinsDesc: 'Mais moedas',
      sortNameAsc: 'Nome (A-Z)',
      sortRecent: 'Adicionados recente',
      emptyParticipants: 'Nenhum participante cadastrado ainda.',
      alreadyWonBadge: 'Já Ganhou',
      missingCoins: 'Faltam',
      ticketSingular: 'bilhete',
      ticketPlural: 'bilhetes',
    },
    ticketSearch: {
      title: 'Busca Rápida de Bilhetes',
      subtitle: 'Consulte a qual participante pertence qualquer número de bilhete.',
      searchPlaceholder: 'Digite o número do bilhete (ex.: 42)...',
      searchBtn: 'Buscar Bilhete',
      resultFound: 'Bilhete Encontrado',
      resultNotFound: 'Nenhum bilhete encontrado para este número.',
      ticketNumberLabel: 'Número do Bilhete',
      ownerLabel: 'Participante Proprietário',
      roomLabel: 'Mesa / Sala',
    },
    statsProbabilities: {
      title: 'Probabilidades & Estatísticas da Mesa',
      subtitle: 'Análise matemática da distribuição de bilhetes e chances de vitória.',
      totalPool: 'Total de Bilhetes em Disputa',
      chanceLabel: 'Chance de vitória',
      ticketsHeader: 'Bilhetes Atribuídos',
    },
    drawHistory: {
      title: 'Resultados & Histórico de Sorteios',
      subtitle: 'Registro oficial auditável de todos os ganhadores contemplados.',
      emptyHistory: 'Nenhum ganhador registrado nesta sessão ainda.',
      drawnAtLabel: 'Sorteado em',
      certificateBtn: 'Certificado PDF',
      victoryCardBtn: 'Card de Vitória',
    },
    howItWorks: {
      title: 'Como Funciona o GIO DA SORTE',
      subtitle: 'Guia rápido para realizar sorteios justos, transparentes e emocionantes.',
      step1Title: '1. Cadastre Participantes',
      step1Desc: 'Adicione participantes e defina suas moedas acumuladas ou importe uma planilha CSV.',
      step2Title: '2. Configure a Série',
      step2Desc: 'Ajuste a taxa de conversão de moedas por bilhete e escolha o modo de animação (Globo ou Roleta).',
      step3Title: '3. Realize o Sorteio',
      step3Desc: 'Gire o globo criptográfico ao vivo, emita certificados PDF e celebre com os ganhadores!',
    },
    supportTab: {
      title: 'Central de Apoio & Doação',
      subtitle: 'Apoie o desenvolvimento contínuo da plataforma GIO DA SORTE.',
      pixTitle: 'Contribuição via Pix',
      pixDesc: 'Utilize a chave Pix abaixo para apoiar o projeto com qualquer valor.',
      copyPixKey: 'Copiar Chave Pix',
    },
    cookieBanner: {
      message: 'Utilizamos cookies essenciais para garantir o funcionamento seguro da plataforma e preferência de idioma. Consulte nossa',
      acceptAll: 'Aceitar e Continuar',
      customize: 'Preferências',
      privacyPolicy: 'Política de Privacidade',
    },
  },
  'en-US': {
    common: {
      brandSubtitle: 'Live Raffle Stage',
      organizerFallback: 'Organizer',
      cloudAccount: 'Cloud Account',
      cloudActive: 'Cloud Active',
      localMode: 'Local Mode',
      savedInBrowser: 'Saved in browser',
      savingChanges: 'Saving changes...',
      offline: 'Offline',
      synced: 'Synced',
      syncError: 'Sync error',
      install: 'Install',
      searchPlaceholder: 'Search raffles, participants, or codes...',
      searchAria: 'Search raffles, participants, or codes',
      soundOn: 'Sound enabled',
      soundOff: 'Sound muted',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      copied: 'Copied!',
      copy: 'Copy',
      active: 'Active',
      language: 'Language',
      languageDescription: 'Choose the language for the interface and PDF certificates.',
    },
    nav: {
      dashboard: 'Dashboard',
      raffles: 'Raffles',
      participants: 'Participants',
      tickets: 'Tickets',
      chances: 'Odds',
      results: 'Results',
      comments: 'Comments',
      stageAndLives: 'Stage & Live',
      presentationMode: 'Big Screen Mode',
      obsOverlay: 'OBS Overlay',
      prizePodium: 'Prize Podium',
      printTickets: 'Print Tickets',
      howItWorks: 'How It Works',
      manageAccount: 'Manage Account',
      connectCloud: 'Connect Cloud',
      needHelp: 'Need help?',
      supportAndHelp: 'Support & Help Center',
      home: 'Home',
      account: 'Profile',
      signOut: 'Sign Out',
      publicCode: 'Public Code',
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar',
      greetingPrefix: 'Hello',
      dashboardSubtitle: 'Here is the live overview of your raffle platform.',
      sectionSubtitle: 'GIO DA SORTE Official Platform',
      tabTitles: {
        draw: 'Raffle Stage',
        search: 'Ticket Lookup',
        stats: 'Odds & Analytics',
        history: 'Results & History',
        commentPro: 'Comment Giveaway',
        help: 'How It Works',
        support: 'Support Project',
      },
    },
    hero: {
      titlePrefix: 'Raffle ',
      titleHighlight: 'Stage',
      subtitle: 'Create, manage, and host your giveaways with cryptographic security, transparency, and real-time flair.',
      newRaffle: 'New Raffle',
      singleTables: 'Raffle Rooms',
      multiMode: 'Multi Mode',
      officialStage: 'Official Stage',
      officialStageDesc: 'Broadcast-ready tools prepared for your live stream.',
      capCsprng: 'Auditable CSPRNG draws',
      capRealtime: 'Real-time Wheel & Drum',
      capBroadcast: 'Big Screen & OBS Overlay',
      capCloud: 'Multi-rooms & Cloud Sync',
      bigScreen: 'Big Screen',
    },
    draw: {
      prizeInPlay: 'Active Prize',
      photoActive: 'Photo Ready',
      noPhoto: 'No Photo',
      prizeWithPhotoHint: 'This image will appear on the big screen, ticket, and PDF certificate.',
      prizeNoPhotoHint: 'Add a prize photo to excite your participants!',
      configPrizeAndImage: 'Configure Prize & Photo',
      rulesAndBackup: 'Rules & Series Backup',
      blueTicket: 'Blue Ticket',
      fortuneWheel: 'Fortune Wheel',
      battleRoyale: 'Battle Royale Mode',
      elimination: 'Elimination',
      drawNow: 'Draw Now',
      drawingNumber: 'Drawing Ticket...',
      drawingShort: 'Drawing...',
      prizePodiumBtn: 'Podium & Prizes',
      auditBtn: 'Audit (10k)',
      generateVictoryCard: 'Create Victory Card',
      excludeWinnersLabel: 'Exclude previous winners from next draws',
      clearParticipantsOnFinishLabel: 'Automatically clear participants after finishing a draw',
      clearParticipantsOnFinishHint: 'Empties the participant list once a winner is revealed (winner history is preserved).',
      roundPrizeLabel: 'Prize for this round:',
      roundPrizePlaceholder: 'e.g. Smartphone, $100 Gift Card, Headset...',
      changePhoto: 'Change Photo',
      addPhoto: '+ Photo',
      previousWinners: 'Previous Winners',
      drawnSingular: 'winner',
      drawnPlural: 'winners',
      clearHistory: 'Clear history',
      confirmClear: 'Are you sure?',
      yesClear: 'Yes, Clear',
      standardDraw: 'Standard draw',
      officialTicketSeries: 'Official Ticket · GIO DA SORTE',
      seriesPrefix: 'SERIES',
      drawingTicketHeading: 'Drawing Ticket...',
      winningNumberHeading: 'Winning Number',
      luckyNumberHeading: 'Lucky Number',
      spinningDrum: 'Spinning the lucky drum...',
      confirmedWinner: 'Confirmed Winner',
      readyToDraw: 'Ready to Draw',
      winningTicketAmong: 'Winning ticket out of',
      ticketsCompetingInRoom: 'tickets competing in this room',
      readyForDrawPrefix: 'Ready to draw!',
      readyForDrawSuffix: 'tickets are competing.',
      addParticipantsPrompt: 'Add participants and coins to get started.',
      useDrum: 'Use Drum',
      wheelShort: 'Wheel',
      cardShort: 'Card',
    },
    overlay: {
      officialDrawInProgress: 'Official Draw in Progress',
      lockingWinner: 'Final Moment · Locking Ticket',
      resultConfirmed: 'Official Result Confirmed',
      officialPrizeFallback: 'Official Prize',
      ticketCompetingSingular: 'eligible ticket',
      ticketCompetingPlural: 'eligible tickets',
      ticketLabel: 'Ticket',
      phaseSpinning: 'Shuffling tickets in the cryptographic drum...',
      phaseSlowing: 'Slowing down the drum...',
      phaseLocking: 'Almost there! Revealing the winning ticket...',
      candidateScanning: 'Scanning candidate',
      winningTicketLabel: 'Winning Ticket',
      confirmedWinnerBadge: 'Confirmed Winner',
      pdfCertificate: 'PDF Certificate',
      victoryCard: 'Victory Card',
      moreConfetti: 'More Confetti',
      continueRaffle: 'Continue Raffle',
      closeAria: 'Close draw animation',
      cryptographicSeal: 'Auditable CSPRNG Selection',
    },
    certificate: {
      modalTitle: 'Official PDF Certificate',
      modalSubtitle: 'Preview, customize the theme, and download a vector A4 landscape certificate for the winner',
      themeDark: 'Modern',
      themeRoyalGold: 'Luxury',
      themeLight: 'Classic',
      formatMeta: 'A4 Landscape · 297 × 210 mm · Vector PDF',
      downloadPdf: 'Download PDF Certificate',
      downloadedPdf: 'PDF Certificate Downloaded!',
      copyData: 'Copy Certificate Details',
      copiedData: 'Details Copied!',
      registeredDataTitle: 'Document Verification Data',
      registeredDataDesc: 'Fields below are automatically populated from the official draw and can be customized before exporting.',
      winnerLabel: 'Winner',
      drawnTicketLabel: 'Winning Ticket',
      prizeLabel: 'Prize',
      timestampLabel: 'Timestamp',
      utcRefLabel: 'UTC Reference',
      raffleNameField: 'Raffle Title',
      raffleNamePlaceholder: 'e.g. Grand Live Giveaway',
      organizerField: 'Organizer / Signature',
      organizerPlaceholder: 'Channel or organizer name',
      noteField: 'Certification Statement',
      restoreDefaults: 'Reset defaults',
      docEyebrow: 'GIO DA SORTE  ·  OFFICIAL RAFFLE PLATFORM',
      docTitle: 'OFFICIAL WINNER CERTIFICATE',
      docRaffleHeld: 'OFFICIAL RAFFLE EVENT',
      docCertifiesIntro: 'This document officially confirms and certifies that the verified winner is:',
      docDefaultNote:
        'We hereby certify that the participant above was selected in a proportional draw using auditable cryptographic randomness.',
      docWinningTicket: 'WINNING TICKET',
      docRoomPrefix: 'ROOM',
      docPrizeWon: 'AWARDED PRIZE',
      docDateTime: 'DRAW DATE & TIME',
      docOrganizerSign: 'ORGANIZER / HOST',
      docVerificationCode: 'VERIFICATION CODE',
      docAuditSeal: 'OFFICIAL AUDITED SEAL',
      docRulePrefix: 'Rate',
      docCoinsPerTicket: 'coins/ticket',
      docIssuedAt: 'Issued at',
      docDefaultRaffleName: 'GIO DA SORTE Official Raffle',
      docDefaultPrize: 'Official Prize',
      docDefaultWinner: 'Awarded Participant',
      docFilePrefix: 'certificate-gio-da-sorte',
    },
    profile: {
      modalTitleLoggedIn: 'User Profile Hub',
      modalSubtitleLoggedIn: 'Identity, preferences, language, and cloud synchronization',
      modalTitleLogin: 'Sign In to GIO DA SORTE',
      modalTitleRegister: 'Create Account',
      modalTitleForgot: 'Password Recovery',
      modalSubtitleGuest: 'Protected access, cloud sync, and language preferences',
      tabOverview: 'Profile & Account',
      tabPreferences: 'Preferences & Language',
      tabSecurity: 'Security',
      tabAuth: 'Account Access',
      memberSince: 'Member since',
      lastAccess: 'Last sign-in',
      emailVerified: 'Verified Email',
      verifyEmail: 'Verify Email',
      editProfileName: 'Public Host Identity',
      displayNameLabel: 'Display Name',
      displayNamePlaceholder: 'Your name or channel',
      organizerBrandLabel: 'Signature on Certificates & Stage',
      organizerBrandPlaceholder: 'e.g. Gio Live Channel',
      saveProfileBtn: 'Save Profile Changes',
      profileUpdatedSuccess: 'Profile updated successfully!',
      profileUpdateError: 'Could not update your profile right now.',
      statParticipants: 'Participants',
      statCoins: 'Table Coins',
      statWinners: 'Winners',
      statSync: 'Storage',
      cloudSyncTitle: 'Secure Cloud Synchronization',
      cloudSyncDesc: 'Your participants, rooms, and rules stay encrypted and isolated to your account.',
      saveToCloud: 'Save to Cloud',
      reloadFromCloud: 'Reload from Cloud',
      accountIdLabel: 'Account ID (UID)',
      authProviderLabel: 'Sign-In Method',
      providerGoogle: 'Google OAuth',
      providerEmail: 'Email & Password',
      prefLanguageTitle: 'Platform Language',
      prefLanguageDesc: 'Switch the language across the interface, draw animations, and PDF certificates.',
      prefAudioTitle: 'Sound Effects & Fanfare',
      prefAudioDesc: 'Plays suspense ticks during the spin and fanfare on winner reveal.',
      prefAudioEnabled: 'Audio On',
      prefAudioMuted: 'Audio Muted',
      prefDrawSpeedTitle: 'Draw Animation Duration',
      prefDrawSpeedDesc: 'Adjust the suspense pacing of the live draw drum.',
      speedFast: 'Fast (1.5s)',
      speedStandard: 'Standard (3s)',
      speedSuspense: 'Suspense (5s)',
      prefDrawModeTitle: 'Default Stage Draw Mode',
      prefDrawModeDesc: 'Choose between the Blue Ticket Drum or the Fortune Wheel.',
      securityPasswordTitle: 'Access Credentials',
      securityPasswordBtn: 'Change Password (Step-Up Verification)',
      securityPasswordHeading: 'Change Password (Requires Current Password)',
      currentPasswordLabel: 'Current Password (Security Check)',
      currentPasswordPlaceholder: 'Your current password',
      newPasswordLabel: 'New Password or Passphrase (Min. 8 chars)',
      newPasswordPlaceholder: 'New password or long passphrase',
      confirmPasswordLabel: 'Confirm New Password',
      confirmPasswordPlaceholder: 'Repeat your new password',
      confirmUpdatePassword: 'Confirm & Update Password',
      signOutSectionTitle: 'Device Session',
      signOutSectionDesc: 'Signing out keeps your cloud backup safe while clearing this browser session.',
      signOutBtn: 'Sign Out Safely',
      logoutConfirmTitle: 'Sign-Out Confirmation — Pending Sync',
      retrySyncAndSignOut: 'Retry sync & sign out',
      syncNowAndSignOut: 'Sync now & sign out',
      cancelSignOut: 'Cancel sign-out',
      forceSignOut: 'Sign out anyway and discard unsynced changes',
      loginTab: 'Sign In',
      registerTab: 'Create Account',
      emailLabel: 'Email',
      passwordLabel: 'Password or Passphrase',
      forgotPasswordLink: 'Forgot password?',
      loginWithEmail: 'Sign In with Email',
      loggingIn: 'Signing in...',
      nameOrChannelOptional: 'Name or Channel (Optional)',
      minCharsHint: 'Password or Passphrase (Minimum 8 characters)',
      passphraseHint: 'Long passphrases with spaces and words are supported.',
      createSecureAccount: 'Create Secure Account',
      registering: 'Creating account...',
      forgotHint: 'Enter your email below. If an account exists, we will send a secure password reset link.',
      registeredEmailLabel: 'Registered Email',
      sendRecoveryLink: 'Send Recovery Link',
      sending: 'Sending...',
      backToLogin: 'Back to sign in',
      orConnectWith: 'or continue with',
      continueWithGoogle: 'Continue with Google',
      firebaseSecurityNote: 'Protected authentication powered by Google Firebase',
      localWorkspaceSummary: 'Local Session Summary',
      authWelcomeHeading: 'Welcome back',
      authWelcomeSubtext: 'Sign in to sync your live draws, rooms, and certificates in the cloud.',
      authEmailHeading: 'Sign in with email',
      authEmailSubtext: 'Enter your email and password to access your GIO DA SORTE account.',
      authRegisterHeading: 'Create your account',
      authRegisterSubtext: 'Get started for free and keep your giveaways safely backed up.',
      authForgotHeading: 'Reset your password',
      authForgotSubtext: 'We will send a secure recovery link to your inbox.',
      lastUsedLabel: 'Last used',
      orDivider: 'or',
      continueWithEmail: 'Sign in with email',
      backToMethods: 'Other sign-in options',
      noAccountPrompt: "Don't have an account?",
      createAccountAction: 'Create account',
      hasAccountPrompt: 'Already have an account?',
      signInAction: 'Sign in',
      preferGooglePrompt: 'Prefer instant sign-in?',
      legalNoticePrefix: 'By continuing, you agree to our',
      legalNoticeAnd: 'and',
      termsLabel: 'Terms of Use',
      privacyLabel: 'Privacy Policy',
      registerConsentPrefix: 'I confirm I am 18 or older (or have legal guardian consent) and agree to the',
      registerConsentSuffix: 'Your email is used strictly for authentication and account security.',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      throttleWaitPrefix: 'Please wait',
      throttleWaitSuffix: 'before trying again.',
      guestPreferencesBtn: 'Preferences',
      connectingGoogle: 'Connecting with Google...',
    },
    participantsSection: {
      title: 'Participant Management',
      subtitle: 'Add participants, adjust coins, and bulk import via CSV.',
      addParticipant: 'Add Participant',
      namePlaceholder: 'Participant name (e.g. John Doe)',
      coinsLabel: 'Coins',
      addBtn: 'Add',
      importCsv: 'Import CSV / Excel',
      generateTest: 'Test Data',
      clearAll: 'Clear All',
      searchPlaceholder: 'Filter participants...',
      totalParticipants: 'registered participants',
      totalCoins: 'total coins',
      emptyList: 'No participants registered in this room yet.',
    },
    multiRaffle: {
      title: 'Simultaneous Rooms',
      subtitle: 'Run multiple giveaways in parallel with independent identities and prizes.',
      addNewRoom: 'New Raffle Room',
      activeRoom: 'Active Room',
      participantCount: 'participants',
      manageRoom: 'Manage Room',
      deleteRoom: 'Delete Room',
    },
    settingsModal: {
      title: 'Settings & Series Rules',
      subtitle: 'Customize ticket rate, draw mode, sound effects, and room identity.',
      identityTab: 'Identity & Raffle',
      rulesTab: 'Series Rules',
      backupTab: 'Backup & Restore',
    },
    summaryStrip: {
      prizeInPlay: 'Active Prize',
      addPhoto: 'Add photo',
      generateNewHash: 'Generate New',
      participantsCount: 'participant',
      eligibleTickets: 'eligible tickets',
      coinsPerTicket: 'coins/ticket',
      winnersCount: 'winners',
      changePrize: 'Change Prize',
      prizePhoto: 'Prize Photo',
      queue: 'Queue',
      bigScreen: 'Big Screen',
      obs: 'OBS',
      rules: 'Rules',
      ticketsProgress: 'tickets',
    },
    participantManager: {
      addParticipantTitle: 'Add Participant',
      testBtn: 'Test',
      bulkBtn: 'Paste List',
      closeList: 'Close List',
      csvBtn: 'CSV',
      closeCsv: 'Close CSV',
      importFileBtn: 'Import File',
      nameLabel: 'Participant Name',
      coinsLabel: 'Accumulated Coins',
      addBtn: 'Add',
      bulkTitle: 'Paste Participant List',
      bulkHint: 'Format: Name 200 (one per line)',
      clearBtn: 'Clear',
      processBtn: 'Process & Add',
      csvTitle: 'Import Participants via CSV',
      csvDesc: 'Upload a .csv file with name and coins columns.',
      downloadSampleCsv: 'Download .CSV Sample',
      nameColumn: 'Name Column',
      coinsColumn: 'Coins Column',
      headerCheckbox: 'First row is header',
      validBadge: 'Valid',
      estTickets: 'Est. Tickets',
      ignoredBadge: 'Ignored',
      replaceCheckbox: 'Replace existing list (clear current)',
      importCountBtn: 'Import Participants',
      capacityExceededAlert: 'Ticket capacity exceeded!',
      sampleDataAlert: 'Demo sample list loaded',
      participantsHeader: 'Participants',
      filterPlaceholder: 'Filter name...',
      sortTicketsDesc: 'Most tickets',
      sortCoinsDesc: 'Most coins',
      sortNameAsc: 'Name (A-Z)',
      sortRecent: 'Recently added',
      emptyParticipants: 'No participants registered in this room yet.',
      alreadyWonBadge: 'Already Won',
      missingCoins: 'Need',
      ticketSingular: 'ticket',
      ticketPlural: 'tickets',
    },
    ticketSearch: {
      title: 'Quick Ticket Lookup',
      subtitle: 'Look up which participant holds any ticket number.',
      searchPlaceholder: 'Enter ticket number (e.g. 42)...',
      searchBtn: 'Search Ticket',
      resultFound: 'Ticket Found',
      resultNotFound: 'No ticket found for this number.',
      ticketNumberLabel: 'Ticket Number',
      ownerLabel: 'Owning Participant',
      roomLabel: 'Room',
    },
    statsProbabilities: {
      title: 'Table Odds & Analytics',
      subtitle: 'Mathematical breakdown of ticket distribution and win probabilities.',
      totalPool: 'Total Tickets in Play',
      chanceLabel: 'Win probability',
      ticketsHeader: 'Assigned Tickets',
    },
    drawHistory: {
      title: 'Results & Draw History',
      subtitle: 'Official auditable record of all awarded winners.',
      emptyHistory: 'No winners recorded in this session yet.',
      drawnAtLabel: 'Drawn at',
      certificateBtn: 'PDF Certificate',
      victoryCardBtn: 'Victory Card',
    },
    howItWorks: {
      title: 'How GIO DA SORTE Works',
      subtitle: 'Quick guide to running fair, transparent, and exciting giveaways.',
      step1Title: '1. Register Participants',
      step1Desc: 'Add participants and set their accumulated coins or import a CSV spreadsheet.',
      step2Title: '2. Configure Series',
      step2Desc: 'Adjust the coin-to-ticket conversion rate and choose the animation mode (Drum or Wheel).',
      step3Title: '3. Host the Draw',
      step3Desc: 'Spin the cryptographic drum live, export PDF certificates, and celebrate with winners!',
    },
    supportTab: {
      title: 'Support & Donation Center',
      subtitle: 'Support the ongoing development of the GIO DA SORTE platform.',
      pixTitle: 'Pix Contribution',
      pixDesc: 'Use the Pix key below to support the project with any amount.',
      copyPixKey: 'Copy Pix Key',
    },
    cookieBanner: {
      message: 'We use essential cookies to ensure secure platform operation and language preferences. See our',
      acceptAll: 'Accept & Continue',
      customize: 'Preferences',
      privacyPolicy: 'Privacy Policy',
    },
  },
  'es-ES': {
    common: {
      brandSubtitle: 'Mesa de Sorteos en Vivo',
      organizerFallback: 'Organizador',
      cloudAccount: 'Cuenta Nube',
      cloudActive: 'Nube Activa',
      localMode: 'Modo Local',
      savedInBrowser: 'Guardado en navegador',
      savingChanges: 'Guardando cambios...',
      offline: 'Sin conexión',
      synced: 'Sincronizado',
      syncError: 'Error de sincronización',
      install: 'Instalar',
      searchPlaceholder: 'Buscar sorteos, participantes o códigos...',
      searchAria: 'Buscar sorteos, participantes o códigos',
      soundOn: 'Sonido activado',
      soundOff: 'Sonido silenciado',
      close: 'Cerrar',
      cancel: 'Cancelar',
      save: 'Guardar',
      copied: '¡Copiado!',
      copy: 'Copiar',
      active: 'Activo',
      language: 'Idioma',
      languageDescription: 'Elige el idioma de la interfaz y de los certificados PDF.',
    },
    nav: {
      dashboard: 'Panel',
      raffles: 'Sorteos',
      participants: 'Participantes',
      tickets: 'Boletos',
      chances: 'Probabilidades',
      results: 'Resultados',
      comments: 'Comentarios',
      stageAndLives: 'Escenario y Directos',
      presentationMode: 'Modo Pantalla',
      obsOverlay: 'OBS Overlay',
      prizePodium: 'Podio y Premios',
      printTickets: 'Imprimir Boletos',
      howItWorks: 'Cómo Funciona',
      manageAccount: 'Gestionar Cuenta',
      connectCloud: 'Conectar Nube',
      needHelp: '¿Necesitas ayuda?',
      supportAndHelp: 'Apoyo y Centro',
      home: 'Inicio',
      account: 'Perfil',
      signOut: 'Salir',
      publicCode: 'Código Público',
      collapseSidebar: 'Contraer menú lateral',
      expandSidebar: 'Expandir menú lateral',
      greetingPrefix: 'Hola',
      dashboardSubtitle: 'Aquí tienes el resumen en tiempo real de tu plataforma de sorteos.',
      sectionSubtitle: 'Plataforma oficial GIO DA SORTE',
      tabTitles: {
        draw: 'Mesa de Sorteo',
        search: 'Buscar Boletos',
        stats: 'Probabilidades y Métricas',
        history: 'Resultados e Historial',
        commentPro: 'Sorteo por Comentarios',
        help: 'Cómo Funciona',
        support: 'Apoyar el Proyecto',
      },
    },
    hero: {
      titlePrefix: 'Mesa de ',
      titleHighlight: 'Sorteo',
      subtitle: 'Crea, gestiona y realiza tus sorteos con seguridad criptográfica, transparencia y en tiempo real.',
      newRaffle: 'Nuevo Sorteo',
      singleTables: 'Mesas de Sorteo',
      multiMode: 'Modo Múltiple',
      officialStage: 'Escenario Oficial',
      officialStageDesc: 'Herramientas oficiales listas para tu transmisión en vivo.',
      capCsprng: 'Sorteos CSPRNG auditables',
      capRealtime: 'Ruleta y Globo en tiempo real',
      capBroadcast: 'Modo Pantalla y OBS Overlay',
      capCloud: 'Salas simultáneas y Nube',
      bigScreen: 'Pantalla',
    },
    draw: {
      prizeInPlay: 'Premio en Juego',
      photoActive: 'Foto Activa',
      noPhoto: 'Sin Foto',
      prizeWithPhotoHint: 'La imagen se mostrará en la pantalla, boleto y certificado PDF.',
      prizeNoPhotoHint: '¡Añade una foto del premio para entusiasmar a tus participantes!',
      configPrizeAndImage: 'Configurar Premio e Imagen',
      rulesAndBackup: 'Reglas y Respaldo',
      blueTicket: 'Boleto Azul',
      fortuneWheel: 'Ruleta de la Fortuna',
      battleRoyale: 'Modo Battle Royale',
      elimination: 'Eliminatoria',
      drawNow: 'Sortear Ahora',
      drawingNumber: 'Sorteando Número...',
      drawingShort: 'Sorteando...',
      prizePodiumBtn: 'Podio y Premios',
      auditBtn: 'Auditoría (10k)',
      generateVictoryCard: 'Crear Tarjeta de Victoria',
      excludeWinnersLabel: 'Quien ya ganó no participa de nuevo',
      clearParticipantsOnFinishLabel: 'Limpiar participantes automáticamente al finalizar un sorteo',
      clearParticipantsOnFinishHint: 'Vacía la lista de participantes tras revelar al ganador (conserva el historial de ganadores).',
      roundPrizeLabel: 'Premio de esta ronda:',
      roundPrizePlaceholder: 'Ej.: Smartphone, Premio $100, Auriculares...',
      changePhoto: 'Cambiar Foto',
      addPhoto: '+ Foto',
      previousWinners: 'Ganadores Anteriores',
      drawnSingular: 'ganador',
      drawnPlural: 'ganadores',
      clearHistory: 'Limpiar historial',
      confirmClear: '¿Estás seguro?',
      yesClear: 'Sí, Limpiar',
      standardDraw: 'Sorteo estándar',
      officialTicketSeries: 'Boleto Oficial · GIO DA SORTE',
      seriesPrefix: 'SERIE',
      drawingTicketHeading: 'Sorteando Boleto...',
      winningNumberHeading: 'Número Premiado',
      luckyNumberHeading: 'Número de la Suerte',
      spinningDrum: 'Girando el globo de la suerte...',
      confirmedWinner: 'Ganador Confirmado',
      readyToDraw: 'Listo para Sortear',
      winningTicketAmong: 'Boleto premiado entre',
      ticketsCompetingInRoom: 'boletos participando en esta mesa',
      readyForDrawPrefix: '¡Listo para el sorteo!',
      readyForDrawSuffix: 'boletos están participando.',
      addParticipantsPrompt: 'Registra participantes y añade monedas para comenzar.',
      useDrum: 'Usar Globo',
      wheelShort: 'Ruleta',
      cardShort: 'Tarjeta',
    },
    overlay: {
      officialDrawInProgress: 'Sorteo Oficial en Curso',
      lockingWinner: 'Momento Decisivo · Fijando Boleto',
      resultConfirmed: 'Resultado Oficial Confirmado',
      officialPrizeFallback: 'Premio Oficial',
      ticketCompetingSingular: 'boleto participando',
      ticketCompetingPlural: 'boletos participando',
      ticketLabel: 'Boleto',
      phaseSpinning: 'Mezclando boletos en el globo criptográfico...',
      phaseSlowing: 'Reduciendo velocidad del globo...',
      phaseLocking: '¡Ya casi! Revelando el número premiado...',
      candidateScanning: 'Participante en foco',
      winningTicketLabel: 'Boleto Premiado',
      confirmedWinnerBadge: 'Ganador Confirmado',
      pdfCertificate: 'Certificado PDF',
      victoryCard: 'Tarjeta de Victoria',
      moreConfetti: 'Más Confeti',
      continueRaffle: 'Continuar en el Sorteo',
      closeAria: 'Cerrar animación del sorteo',
      cryptographicSeal: 'Selección auditable CSPRNG',
    },
    certificate: {
      modalTitle: 'Certificado Oficial en PDF',
      modalSubtitle: 'Previsualiza, personaliza el estilo y descarga el certificado vectorial A4 horizontal para el ganador',
      themeDark: 'Moderno',
      themeRoyalGold: 'Lujo',
      themeLight: 'Clásico',
      formatMeta: 'A4 Horizontal · 297 × 210 mm · Vectorial PDF',
      downloadPdf: 'Descargar Certificado PDF',
      downloadedPdf: '¡Certificado PDF Descargado!',
      copyData: 'Copiar Datos del Certificado',
      copiedData: '¡Datos Copiados!',
      registeredDataTitle: 'Datos Registrados en el Documento',
      registeredDataDesc: 'Los campos se completan automáticamente con el sorteo oficial y pueden ajustarse antes de exportar.',
      winnerLabel: 'Ganador(a)',
      drawnTicketLabel: 'Boleto Premiado',
      prizeLabel: 'Premio',
      timestampLabel: 'Fecha y Hora',
      utcRefLabel: 'Referencia UTC',
      raffleNameField: 'Nombre del Sorteo',
      raffleNamePlaceholder: 'Ej: Gran Sorteo en Vivo',
      organizerField: 'Organizador / Firma',
      organizerPlaceholder: 'Nombre del canal u organizador',
      noteField: 'Texto de Certificación',
      restoreDefaults: 'Restaurar valores',
      docEyebrow: 'GIO DA SORTE  ·  PLATAFORMA OFICIAL DE SORTEOS',
      docTitle: 'CERTIFICADO OFICIAL DE PREMIACIÓN',
      docRaffleHeld: 'SORTEO REALIZADO',
      docCertifiesIntro: 'Este documento confirma y certifica oficialmente que el(la) ganador(a) es:',
      docDefaultNote:
        'Certificamos que el participante indicado resultó ganador en un sorteo proporcional con selección criptográfica auditable.',
      docWinningTicket: 'BOLETO PREMIADO',
      docRoomPrefix: 'SALA',
      docPrizeWon: 'PREMIO OTORGADO',
      docDateTime: 'FECHA Y HORA DEL SORTEO',
      docOrganizerSign: 'ORGANIZADOR / RESPONSABLE',
      docVerificationCode: 'CÓDIGO DE VERIFICACIÓN',
      docAuditSeal: 'SELLO OFICIAL AUDITADO',
      docRulePrefix: 'Regla',
      docCoinsPerTicket: 'monedas/boleto',
      docIssuedAt: 'Emitido el',
      docDefaultRaffleName: 'Sorteo Oficial GIO DA SORTE',
      docDefaultPrize: 'Premio Oficial',
      docDefaultWinner: 'Participante Premiado',
      docFilePrefix: 'certificado-gio-da-sorte',
    },
    profile: {
      modalTitleLoggedIn: 'Espacio de Perfil',
      modalSubtitleLoggedIn: 'Identidad, preferencias, idioma y sincronización en la nube',
      modalTitleLogin: 'Iniciar Sesión en GIO DA SORTE',
      modalTitleRegister: 'Crear Nueva Cuenta',
      modalTitleForgot: 'Recuperación de Acceso',
      modalSubtitleGuest: 'Acceso seguro, nube y preferencias de idioma',
      tabOverview: 'Perfil y Cuenta',
      tabPreferences: 'Preferencias e Idioma',
      tabSecurity: 'Seguridad',
      tabAuth: 'Acceso a Cuenta',
      memberSince: 'Miembro desde',
      lastAccess: 'Último acceso',
      emailVerified: 'Correo Verificado',
      verifyEmail: 'Verificar Correo',
      editProfileName: 'Identidad Pública del Organizador',
      displayNameLabel: 'Nombre Visible',
      displayNamePlaceholder: 'Tu nombre o canal',
      organizerBrandLabel: 'Firma en Certificados y Pantalla',
      organizerBrandPlaceholder: 'Ej: Canal de Gio',
      saveProfileBtn: 'Guardar Cambios del Perfil',
      profileUpdatedSuccess: '¡Perfil actualizado con éxito!',
      profileUpdateError: 'No fue posible actualizar el perfil en este momento.',
      statParticipants: 'Participantes',
      statCoins: 'Monedas en Mesa',
      statWinners: 'Ganadores',
      statSync: 'Almacenamiento',
      cloudSyncTitle: 'Sincronización Segura en la Nube',
      cloudSyncDesc: 'Tus participantes, salas y reglas quedan protegidos con acceso exclusivo para tu cuenta.',
      saveToCloud: 'Guardar en la Nube',
      reloadFromCloud: 'Recargar de la Nube',
      accountIdLabel: 'ID de Cuenta (UID)',
      authProviderLabel: 'Proveedor de Acceso',
      providerGoogle: 'Google OAuth',
      providerEmail: 'Correo y Contraseña',
      prefLanguageTitle: 'Idioma de la Plataforma',
      prefLanguageDesc: 'Cambia el idioma de la interfaz, las animaciones y los certificados PDF.',
      prefAudioTitle: 'Efectos de Sonido y Fanfarria',
      prefAudioDesc: 'Activa sonidos de suspenso al girar y fanfarria al revelar al ganador.',
      prefAudioEnabled: 'Audio Activado',
      prefAudioMuted: 'Audio Silenciado',
      prefDrawSpeedTitle: 'Duración de la Animación del Sorteo',
      prefDrawSpeedDesc: 'Ajusta el ritmo de suspenso del globo en vivo.',
      speedFast: 'Ágil (1,5s)',
      speedStandard: 'Estándar (3s)',
      speedSuspense: 'Suspenso (5s)',
      prefDrawModeTitle: 'Modo Visual Predeterminado',
      prefDrawModeDesc: 'Elige entre el Globo de Boletos Azul o la Ruleta de la Fortuna.',
      securityPasswordTitle: 'Credenciales de Acceso',
      securityPasswordBtn: 'Cambiar Contraseña (Verificación en 2 Pasos)',
      securityPasswordHeading: 'Cambiar Contraseña (Requiere Contraseña Actual)',
      currentPasswordLabel: 'Contraseña Actual (Verificación de Seguridad)',
      currentPasswordPlaceholder: 'Tu contraseña actual',
      newPasswordLabel: 'Nueva Contraseña o Frase (Mín. 8 caracteres)',
      newPasswordPlaceholder: 'Nueva contraseña o frase larga',
      confirmPasswordLabel: 'Confirmar Nueva Contraseña',
      confirmPasswordPlaceholder: 'Repite la nueva contraseña',
      confirmUpdatePassword: 'Confirmar y Actualizar Contraseña',
      signOutSectionTitle: 'Sesión en este Dispositivo',
      signOutSectionDesc: 'Al cerrar sesión, tus datos siguen seguros en la nube y se limpia esta sesión local.',
      signOutBtn: 'Cerrar Sesión de Forma Segura',
      logoutConfirmTitle: 'Confirmación de Salida — Sincronización Pendiente',
      retrySyncAndSignOut: 'Reintentar sincronizar y salir',
      syncNowAndSignOut: 'Sincronizar ahora y salir',
      cancelSignOut: 'Cancelar cierre de sesión',
      forceSignOut: 'Salir de todos modos y descartar datos sin sincronizar',
      loginTab: 'Entrar',
      registerTab: 'Crear Cuenta',
      emailLabel: 'Correo Electrónico',
      passwordLabel: 'Contraseña o Frase de Acceso',
      forgotPasswordLink: '¿Olvidaste tu contraseña?',
      loginWithEmail: 'Entrar con Correo',
      loggingIn: 'Iniciando sesión...',
      nameOrChannelOptional: 'Nombre o Canal (Opcional)',
      minCharsHint: 'Contraseña o Frase (Mínimo 8 caracteres)',
      passphraseHint: 'Puedes usar frases largas con espacios, letras y palabras.',
      createSecureAccount: 'Crear Cuenta Segura',
      registering: 'Registrando...',
      forgotHint: 'Ingresa tu correo abajo. Si existe una cuenta registrada, enviaremos un enlace seguro para restablecer tu contraseña.',
      registeredEmailLabel: 'Correo Registrado',
      sendRecoveryLink: 'Enviar Enlace de Recuperación',
      sending: 'Enviando...',
      backToLogin: 'Volver al inicio de sesión',
      orConnectWith: 'o conéctate con',
      continueWithGoogle: 'Continuar con Google',
      firebaseSecurityNote: 'Autenticación protegida por Google Firebase',
      localWorkspaceSummary: 'Resumen de la Sesión Local',
      authWelcomeHeading: 'Te damos la bienvenida',
      authWelcomeSubtext: 'Accede a tu cuenta para sincronizar sorteos, salas y certificados en la nube.',
      authEmailHeading: 'Entrar con correo',
      authEmailSubtext: 'Ingresa tu correo y contraseña para acceder a tu cuenta GIO DA SORTE.',
      authRegisterHeading: 'Crea tu cuenta',
      authRegisterSubtext: 'Comienza gratis y mantén tus sorteos protegidos en la nube.',
      authForgotHeading: 'Recuperar acceso',
      authForgotSubtext: 'Enviaremos un enlace seguro para que restablezcas tu contraseña.',
      lastUsedLabel: 'Último utilizado',
      orDivider: 'o',
      continueWithEmail: 'Entrar con correo',
      backToMethods: 'Otras opciones de acceso',
      noAccountPrompt: '¿Aún no tienes cuenta?',
      createAccountAction: 'Crear cuenta',
      hasAccountPrompt: '¿Ya tienes una cuenta?',
      signInAction: 'Entrar',
      preferGooglePrompt: '¿Prefieres acceso instantáneo?',
      legalNoticePrefix: 'Al continuar, aceptas nuestros',
      legalNoticeAnd: 'y',
      termsLabel: 'Términos de Uso',
      privacyLabel: 'Política de Privacidad',
      registerConsentPrefix: 'Declaro tener 18 años o más (o autorización legal) y acepto los',
      registerConsentSuffix: 'Tu correo se usa exclusivamente para acceso y seguridad de tu cuenta.',
      showPasswordAria: 'Mostrar contraseña',
      hidePasswordAria: 'Ocultar contraseña',
      throttleWaitPrefix: 'Espera',
      throttleWaitSuffix: 'antes de intentarlo de nuevo.',
      guestPreferencesBtn: 'Preferencias',
      connectingGoogle: 'Conectando con Google...',
    },
    participantsSection: {
      title: 'Gestión de Participantes',
      subtitle: 'Añade participantes, ajusta monedas y realiza importaciones masivas por CSV.',
      addParticipant: 'Añadir Participante',
      namePlaceholder: 'Nombre del participante (ej.: Juan Pérez)',
      coinsLabel: 'Monedas',
      addBtn: 'Añadir',
      importCsv: 'Importar CSV / Excel',
      generateTest: 'Datos de Prueba',
      clearAll: 'Limpiar Todo',
      searchPlaceholder: 'Filtrar participantes...',
      totalParticipants: 'participantes registrados',
      totalCoins: 'monedas en total',
      emptyList: 'Ningún participante registrado en esta mesa todavía.',
    },
    multiRaffle: {
      title: 'Salas Simultáneas',
      subtitle: 'Ejecuta múltiples sorteos en paralelo con identidades y premios independientes.',
      addNewRoom: 'Nueva Sala de Sorteo',
      activeRoom: 'Sala Activa',
      participantCount: 'participantes',
      manageRoom: 'Gestionar Sala',
      deleteRoom: 'Eliminar Sala',
    },
    settingsModal: {
      title: 'Configuración y Reglas de la Serie',
      subtitle: 'Personaliza la tasa de boletos, modo de sorteo, efectos de sonido e identidad.',
      identityTab: 'Identidad y Sorteo',
      rulesTab: 'Reglas de la Serie',
      backupTab: 'Respaldo y Restauración',
    },
    summaryStrip: {
      prizeInPlay: 'Premio en juego',
      addPhoto: 'Añadir foto',
      generateNewHash: 'Generar Nuevo',
      participantsCount: 'participante',
      eligibleTickets: 'boletos elegibles',
      coinsPerTicket: 'monedas/boleto',
      winnersCount: 'ganadores',
      changePrize: 'Cambiar Premio',
      prizePhoto: 'Foto del Premio',
      queue: 'Cola',
      bigScreen: 'Pantalla',
      obs: 'OBS',
      rules: 'Reglas',
      ticketsProgress: 'boletos',
    },
    participantManager: {
      addParticipantTitle: 'Añadir Participante',
      testBtn: 'Prueba',
      bulkBtn: 'Pegar Lista',
      closeList: 'Cerrar Lista',
      csvBtn: 'CSV',
      closeCsv: 'Cerrar CSV',
      importFileBtn: 'Importar Archivo',
      nameLabel: 'Nombre de la persona',
      coinsLabel: 'Monedas acumuladas',
      addBtn: 'Añadir',
      bulkTitle: 'Pegar Lista de Participantes',
      bulkHint: 'Formato: Nombre 200 (uno por línea)',
      clearBtn: 'Limpiar',
      processBtn: 'Procesar y Añadir',
      csvTitle: 'Importar Participantes vía CSV',
      csvDesc: 'Sube un archivo .csv con columnas de nombre y monedas.',
      downloadSampleCsv: 'Descargar modelo .CSV',
      nameColumn: 'Columna de Nombre',
      coinsColumn: 'Columna de Monedas',
      headerCheckbox: 'La primera fila es encabezado',
      validBadge: 'Válidos',
      estTickets: 'Boletos Est.',
      ignoredBadge: 'Ignorados',
      replaceCheckbox: 'Reemplazar lista existente (borrar actuales)',
      importCountBtn: 'Importar Participantes',
      capacityExceededAlert: '¡Capacidad de boletos agotada!',
      sampleDataAlert: 'Lista de ejemplo de demostración cargada',
      participantsHeader: 'Participantes',
      filterPlaceholder: 'Filtrar nombre...',
      sortTicketsDesc: 'Más boletos',
      sortCoinsDesc: 'Más monedas',
      sortNameAsc: 'Nombre (A-Z)',
      sortRecent: 'Añadidos recientemente',
      emptyParticipants: 'Ningún participante registrado en esta mesa todavía.',
      alreadyWonBadge: 'Ya Ganó',
      missingCoins: 'Faltan',
      ticketSingular: 'boleto',
      ticketPlural: 'boletos',
    },
    ticketSearch: {
      title: 'Búsqueda Rápida de Boletos',
      subtitle: 'Consulte a qué participante pertenece cualquier número de boleto.',
      searchPlaceholder: 'Ingrese número de boleto (ej.: 42)...',
      searchBtn: 'Buscar Boleto',
      resultFound: 'Boleto Encontrado',
      resultNotFound: 'Ningún boleto encontrado para este número.',
      ticketNumberLabel: 'Número de Boleto',
      ownerLabel: 'Participante Propietario',
      roomLabel: 'Mesa / Sala',
    },
    statsProbabilities: {
      title: 'Probabilidades y Analítica de la Mesa',
      subtitle: 'Desglose matemático de la distribución de boletos y probabilidades de victoria.',
      totalPool: 'Total de Boletos en Juego',
      chanceLabel: 'Probabilidad de victoria',
      ticketsHeader: 'Boletos Asignados',
    },
    drawHistory: {
      title: 'Resultados e Historial de Sorteos',
      subtitle: 'Registro oficial auditable de todos los ganadores premiados.',
      emptyHistory: 'Ningún ganador registrado en esta sesión todavía.',
      drawnAtLabel: 'Sorteado el',
      certificateBtn: 'Certificado PDF',
      victoryCardBtn: 'Tarjeta de Victoria',
    },
    howItWorks: {
      title: 'Cómo Funciona GIO DA SORTE',
      subtitle: 'Guía rápida para realizar sorteos justos, transparentes y emocionantes.',
      step1Title: '1. Registra Participantes',
      step1Desc: 'Agrega participantes y define sus monedas acumuladas o importa una hoja de cálculo CSV.',
      step2Title: '2. Configura la Serie',
      step2Desc: 'Ajusta la tasa de conversión de monedas por boleto y elige el modo de animación (Globo o Ruleta).',
      step3Title: '3. Realiza el Sorteo',
      step3Desc: '¡Gira el globo criptográfico en vivo, emite certificados PDF y celebra con los ganadores!',
    },
    supportTab: {
      title: 'Centro de Apoyo y Donación',
      subtitle: 'Apoya el desarrollo continuo de la plataforma GIO DA SORTE.',
      pixTitle: 'Contribución vía Pix',
      pixDesc: 'Utiliza la clave Pix abajo para apoyar el proyecto con cualquier monto.',
      copyPixKey: 'Copiar Clave Pix',
    },
    cookieBanner: {
      message: 'Utilizamos cookies esenciales para garantizar el funcionamiento seguro da plataforma y preferencias de idioma. Consulta nuestra',
      acceptAll: 'Aceptar y Continuar',
      customize: 'Preferencias',
      privacyPolicy: 'Política de Privacidad',
    },
  },
};


