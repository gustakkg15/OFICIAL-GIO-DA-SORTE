import type { AppLocale } from '../i18n/translations';

export interface Stage3FeedbackMessages {
  copyCodeSuccess: (code: string) => string;
  copyTicketSuccess: (name: string, ticket: number) => string;
  copyLinkSuccess: string;
  copyUidSuccess: string;
  copyHashSuccess: string;
  copyError: string;
  hashRegenerateLabel: string;
  hashRegenerateConfirmTitle: string;
  hashRegenerateConfirmBtn: string;
  hashRegenerateCancelBtn: string;
  hashRegeneratedToast: (code: string) => string;
  copyCodeAria: (code: string) => string;
  moreToolsLabel: string;
  lessToolsLabel: string;
  participantAdded: (name: string, coins: number) => string;
  participantRemoved: (name: string) => string;
  participantsBulkAdded: (count: number) => string;
  participantsCleared: string;
  csvExportSuccess: string;
  csvSampleDownloaded: string;
  pdfExportSuccess: string;
  exportError: string;
  backupExportSuccess: string;
  backupRestoreSuccess: (count: number) => string;
  settingsUpdated: (detail: string) => string;
  optionToggled: (label: string, enabled: boolean) => string;
  drawModeChanged: (modeLabel: string) => string;
  simulationCompleted: (count: number) => string;
  simulationError: string;
  roomDuplicated: (name: string) => string;
  roomDeleted: (name: string) => string;
  roomWinnersCleared: (name: string) => string;
  historyCleared: string;
  winnerRemoved: (name: string) => string;
  showMoreParticipants: (nextCount: number, remaining: number) => string;
  showAllParticipants: (total: number) => string;
  showingCountSummary: (visible: number, total: number) => string;
  detailsExpand: string;
  detailsCollapse: string;
  auditHashLabel: string;
  raffleCodeLabel: string;
  drawnAtFullLabel: string;
  ticketRangesLabel: string;
  coinsNeededLabel: (coins: number) => string;
  accountDetailsSection: string;
  accountDetailsSubtitle: string;
  syncDetailsSection: string;
  syncDetailsSubtitle: string;
  exportGroupLabel: string;
  destructiveZoneLabel: string;
}

const MESSAGES: Record<AppLocale, Stage3FeedbackMessages> = {
  'pt-BR': {
    copyCodeSuccess: (code) => `Código #${code} copiado para a área de transferência.`,
    copyTicketSuccess: (name, ticket) => `Bilhete #${ticket} de ${name} copiado.`,
    copyLinkSuccess: 'Link público do sorteio copiado.',
    copyUidSuccess: 'ID da conta (UID) copiado.',
    copyHashSuccess: 'Hash SHA-256 copiado para verificação.',
    copyError: 'Não foi possível copiar automaticamente. Verifique a permissão do navegador.',
    hashRegenerateLabel: 'Novo código',
    hashRegenerateConfirmTitle: 'Gerar novo código invalida o link anterior.',
    hashRegenerateConfirmBtn: 'Confirmar novo',
    hashRegenerateCancelBtn: 'Cancelar',
    hashRegeneratedToast: (code) => `Novo código de auditoria gerado: #${code}.`,
    copyCodeAria: (code) => `Copiar código público #${code}`,
    moreToolsLabel: 'Mais ferramentas',
    lessToolsLabel: 'Menos ferramentas',
    participantAdded: (name, coins) => `${name} adicionado(a) com ${coins.toLocaleString('pt-BR')} moedas.`,
    participantRemoved: (name) => `${name} removido(a) da lista.`,
    participantsBulkAdded: (count) => `${count.toLocaleString('pt-BR')} participante${count === 1 ? '' : 's'} adicionado${count === 1 ? '' : 's'} com sucesso.`,
    participantsCleared: 'Todos os participantes foram removidos.',
    csvExportSuccess: 'Arquivo CSV exportado com sucesso.',
    csvSampleDownloaded: 'Modelo de planilha .CSV baixado.',
    pdfExportSuccess: 'Relatório PDF gerado com sucesso.',
    exportError: 'Não foi possível concluir a exportação. Tente novamente.',
    backupExportSuccess: 'Backup completo (.json) baixado com sucesso.',
    backupRestoreSuccess: (count) => `Backup restaurado: ${count.toLocaleString('pt-BR')} participantes carregados.`,
    settingsUpdated: (detail) => `Configuração atualizada: ${detail}.`,
    optionToggled: (label, enabled) => `${label}: ${enabled ? 'ativado' : 'desativado'}.`,
    drawModeChanged: (modeLabel) => `Modo de sorteio alterado para ${modeLabel}.`,
    simulationCompleted: (count) => `Simulação de 10.000 rodadas concluída (${count} participantes).`,
    simulationError: 'Não foi possível executar a simulação agora.',
    roomDuplicated: (name) => `Sala "${name}" duplicada.`,
    roomDeleted: (name) => `Sala "${name}" excluída.`,
    roomWinnersCleared: (name) => `Ganhadores da sala "${name}" limpos.`,
    historyCleared: 'Histórico de sorteios limpo.',
    winnerRemoved: (name) => `Registro de ${name} removido do histórico.`,
    showMoreParticipants: (nextCount, remaining) => `Mostrar mais ${nextCount} (restam ${remaining.toLocaleString('pt-BR')})`,
    showAllParticipants: (total) => `Mostrar todos (${total.toLocaleString('pt-BR')})`,
    showingCountSummary: (visible, total) => `Exibindo ${visible.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} participantes`,
    detailsExpand: 'Ver detalhes',
    detailsCollapse: 'Ocultar detalhes',
    auditHashLabel: 'Referência de auditoria',
    raffleCodeLabel: 'Código do sorteio',
    drawnAtFullLabel: 'Data e hora completas',
    ticketRangesLabel: 'Faixas de bilhetes',
    coinsNeededLabel: (coins) => `Faltam ${coins.toLocaleString('pt-BR')} moedas para o próximo bilhete`,
    accountDetailsSection: 'Identificador e detalhes da conta',
    accountDetailsSubtitle: 'UID da sessão, provedor e sincronização',
    syncDetailsSection: 'Sincronização em nuvem e backup da conta',
    syncDetailsSubtitle: 'Salvar ou recarregar salas vinculadas à conta',
    exportGroupLabel: 'Exportações',
    destructiveZoneLabel: 'Zona de limpeza',
  },
  'en-US': {
    copyCodeSuccess: (code) => `Code #${code} copied to clipboard.`,
    copyTicketSuccess: (name, ticket) => `Ticket #${ticket} for ${name} copied.`,
    copyLinkSuccess: 'Public raffle link copied.',
    copyUidSuccess: 'Account ID (UID) copied.',
    copyHashSuccess: 'SHA-256 hash copied for verification.',
    copyError: 'Could not copy automatically. Check browser clipboard permissions.',
    hashRegenerateLabel: 'New code',
    hashRegenerateConfirmTitle: 'Generating a new code replaces the previous public link.',
    hashRegenerateConfirmBtn: 'Confirm new',
    hashRegenerateCancelBtn: 'Cancel',
    hashRegeneratedToast: (code) => `New audit code generated: #${code}.`,
    copyCodeAria: (code) => `Copy public code #${code}`,
    moreToolsLabel: 'More tools',
    lessToolsLabel: 'Fewer tools',
    participantAdded: (name, coins) => `${name} added with ${coins.toLocaleString('en-US')} coins.`,
    participantRemoved: (name) => `${name} removed from list.`,
    participantsBulkAdded: (count) => `${count.toLocaleString('en-US')} participant${count === 1 ? '' : 's'} added successfully.`,
    participantsCleared: 'All participants were removed.',
    csvExportSuccess: 'CSV file exported successfully.',
    csvSampleDownloaded: 'Sample .CSV template downloaded.',
    pdfExportSuccess: 'PDF report generated successfully.',
    exportError: 'Could not complete the export. Please try again.',
    backupExportSuccess: 'Full backup (.json) downloaded successfully.',
    backupRestoreSuccess: (count) => `Backup restored: ${count.toLocaleString('en-US')} participants loaded.`,
    settingsUpdated: (detail) => `Setting updated: ${detail}.`,
    optionToggled: (label, enabled) => `${label}: ${enabled ? 'enabled' : 'disabled'}.`,
    drawModeChanged: (modeLabel) => `Draw mode switched to ${modeLabel}.`,
    simulationCompleted: (count) => `10,000-draw simulation completed (${count} participants).`,
    simulationError: 'Could not run the simulation right now.',
    roomDuplicated: (name) => `Room "${name}" duplicated.`,
    roomDeleted: (name) => `Room "${name}" deleted.`,
    roomWinnersCleared: (name) => `Winners cleared for "${name}".`,
    historyCleared: 'Draw history cleared.',
    winnerRemoved: (name) => `Record for ${name} removed from history.`,
    showMoreParticipants: (nextCount, remaining) => `Show ${nextCount} more (${remaining.toLocaleString('en-US')} remaining)`,
    showAllParticipants: (total) => `Show all (${total.toLocaleString('en-US')})`,
    showingCountSummary: (visible, total) => `Showing ${visible.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} participants`,
    detailsExpand: 'View details',
    detailsCollapse: 'Hide details',
    auditHashLabel: 'Audit reference',
    raffleCodeLabel: 'Raffle code',
    drawnAtFullLabel: 'Full date & time',
    ticketRangesLabel: 'Ticket ranges',
    coinsNeededLabel: (coins) => `${coins.toLocaleString('en-US')} coins needed for next ticket`,
    accountDetailsSection: 'Account identifier & details',
    accountDetailsSubtitle: 'Session UID, provider, and sync info',
    syncDetailsSection: 'Cloud sync & account backup',
    syncDetailsSubtitle: 'Save or reload workspaces linked to your account',
    exportGroupLabel: 'Exports',
    destructiveZoneLabel: 'Clear zone',
  },
  'es-ES': {
    copyCodeSuccess: (code) => `Código #${code} copiado al portapapeles.`,
    copyTicketSuccess: (name, ticket) => `Boleto #${ticket} de ${name} copiado.`,
    copyLinkSuccess: 'Enlace público del sorteo copiado.',
    copyUidSuccess: 'ID de cuenta (UID) copiado.',
    copyHashSuccess: 'Hash SHA-256 copiado para verificación.',
    copyError: 'No se pudo copiar automáticamente. Revisa los permisos del navegador.',
    hashRegenerateLabel: 'Nuevo código',
    hashRegenerateConfirmTitle: 'Generar un nuevo código reemplaza el enlace público anterior.',
    hashRegenerateConfirmBtn: 'Confirmar nuevo',
    hashRegenerateCancelBtn: 'Cancelar',
    hashRegeneratedToast: (code) => `Nuevo código de auditoría generado: #${code}.`,
    copyCodeAria: (code) => `Copiar código público #${code}`,
    moreToolsLabel: 'Más herramientas',
    lessToolsLabel: 'Menos herramientas',
    participantAdded: (name, coins) => `${name} añadido(a) con ${coins.toLocaleString('es-ES')} monedas.`,
    participantRemoved: (name) => `${name} eliminado(a) de la lista.`,
    participantsBulkAdded: (count) => `${count.toLocaleString('es-ES')} participante${count === 1 ? '' : 's'} añadido${count === 1 ? '' : 's'} con éxito.`,
    participantsCleared: 'Todos los participantes fueron eliminados.',
    csvExportSuccess: 'Archivo CSV exportado con éxito.',
    csvSampleDownloaded: 'Plantilla .CSV descargada.',
    pdfExportSuccess: 'Informe PDF generado con éxito.',
    exportError: 'No se pudo completar la exportación. Inténtalo de nuevo.',
    backupExportSuccess: 'Copia completa (.json) descargada con éxito.',
    backupRestoreSuccess: (count) => `Copia restaurada: ${count.toLocaleString('es-ES')} participantes cargados.`,
    settingsUpdated: (detail) => `Configuración actualizada: ${detail}.`,
    optionToggled: (label, enabled) => `${label}: ${enabled ? 'activado' : 'desactivado'}.`,
    drawModeChanged: (modeLabel) => `Modo de sorteo cambiado a ${modeLabel}.`,
    simulationCompleted: (count) => `Simulación de 10.000 sorteos completada (${count} participantes).`,
    simulationError: 'No se pudo ejecutar la simulación ahora.',
    roomDuplicated: (name) => `Sala "${name}" duplicada.`,
    roomDeleted: (name) => `Sala "${name}" eliminada.`,
    roomWinnersCleared: (name) => `Ganadores de "${name}" borrados.`,
    historyCleared: 'Historial de sorteos borrado.',
    winnerRemoved: (name) => `Registro de ${name} eliminado del historial.`,
    showMoreParticipants: (nextCount, remaining) => `Mostrar ${nextCount} más (quedan ${remaining.toLocaleString('es-ES')})`,
    showAllParticipants: (total) => `Mostrar todos (${total.toLocaleString('es-ES')})`,
    showingCountSummary: (visible, total) => `Mostrando ${visible.toLocaleString('es-ES')} de ${total.toLocaleString('es-ES')} participantes`,
    detailsExpand: 'Ver detalles',
    detailsCollapse: 'Ocultar detalles',
    auditHashLabel: 'Referencia de auditoría',
    raffleCodeLabel: 'Código del sorteo',
    drawnAtFullLabel: 'Fecha y hora completas',
    ticketRangesLabel: 'Rangos de boletos',
    coinsNeededLabel: (coins) => `Faltan ${coins.toLocaleString('es-ES')} monedas para el próximo boleto`,
    accountDetailsSection: 'Identificador y detalles de la cuenta',
    accountDetailsSubtitle: 'UID de sesión, proveedor y sincronización',
    syncDetailsSection: 'Sincronización en la nube y respaldo',
    syncDetailsSubtitle: 'Guardar o recargar salas vinculadas a tu cuenta',
    exportGroupLabel: 'Exportaciones',
    destructiveZoneLabel: 'Zona de borrado',
  },
};

export function getStage3Feedback(locale: AppLocale): Stage3FeedbackMessages {
  return MESSAGES[locale] || MESSAGES['pt-BR'];
}
