/**
 * UA My Account changes.
 *
 * Each rule finds NDE elements with `selector` and changes them in `apply`.
 * UaAccountComponent runs every rule whenever the My Account page changes
 * (new section, list reloads, renewals...), so a rule runs many times on the
 * same element. Every `apply` must therefore be safe to repeat: check
 * whether the element is already changed and do nothing if so. A rule that
 * changes an element every time loops forever.
 *
 * To add a change: add a rule to ACCOUNT_RULES. Find selectors with the
 * snippet in docs/nde-selectors.md, and prefer NDE's data-qa attributes,
 * which change less often than CSS classes.
 */

export interface AccountRule {
  /** What the rule does, for people reading this file. */
  description: string;
  /** CSS selector for the elements to change, searched inside <nde-account>. */
  selector: string;
  /** Changes one matched element. Must do nothing if it's already changed. */
  apply: (el: HTMLElement) => void;
}

/** Sets an element's text only if it differs, so the rule doesn't retrigger itself. */
export function setText(el: HTMLElement, text: string | null): void {
  if (text !== null && el.textContent !== text) el.textContent = text;
}

// --- Overdue loans: "Overdue" without the date -------------------------------

/** English value of the Primo label nui.loan.overdue. Update if Alma's label changes. */
export const OVERDUE_LABEL = 'Overdue';
/** English value of the Primo label nui.loan.fine, kept if fees are displayed. */
export const FINE_LABEL = 'Potential fee';

/**
 * Turns "Overdue: 12/01/2026, 23:59" into "Overdue". Keeps a fee if NDE
 * shows one: "Overdue: 12/01/2026. Potential fee: 5.00" -> "Overdue. Potential fee: 5.00".
 * Returns null for any other text (not overdue, or already changed).
 */
export function stripOverdueDate(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith(OVERDUE_LABEL + ':')) return null;
  const fineAt = trimmed.indexOf(FINE_LABEL + ':');
  return fineAt === -1 ? OVERDUE_LABEL : `${OVERDUE_LABEL}. ${trimmed.slice(fineAt)}`;
}

// --- The rules ---------------------------------------------------------------

export const ACCOUNT_RULES: AccountRule[] = [
  {
    // NDE writes the whole line into one <span> as
    //   label + ': ' + date [+ ', ' + hour] [+ '. Potential fee: X']
    // so CSS can't hide just the date. Loans that aren't overdue
    // ("Due Date: ...") are left alone.
    description: 'Overdue loans say just "Overdue", without the due date',
    selector: [
      '[data-qa="loans-item-due-indication"] > span', // Loans page
      'nde-loans-overview .item-details > span', // Overview page, Loans card
    ].join(', '),
    apply: el => setText(el, stripOverdueDate(el.textContent ?? '')),
  },
];
