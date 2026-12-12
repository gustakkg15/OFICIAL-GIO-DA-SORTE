/**
 * GIO DA SORTE — Modal Layer Stack Registry
 * Tracks currently open dialogs in LIFO order so nested authorized submodals
 * (e.g. LegalDocsModal opened over AccountModal) handle Escape cleanly on the
 * topmost layer without closing parent dialogs underneath.
 */

const openModalStack: string[] = [];

export function pushModalToStack(id: string): void {
  const existingIdx = openModalStack.indexOf(id);
  if (existingIdx !== -1) {
    openModalStack.splice(existingIdx, 1);
  }
  openModalStack.push(id);
}

export function removeModalFromStack(id: string): void {
  const idx = openModalStack.indexOf(id);
  if (idx !== -1) {
    openModalStack.splice(idx, 1);
  }
}

export function isTopModalInStack(id: string): boolean {
  if (openModalStack.length === 0) return true;
  return openModalStack[openModalStack.length - 1] === id;
}

export function getModalStackDepth(): number {
  return openModalStack.length;
}

export function resetModalStack(): void {
  openModalStack.length = 0;
}
