/**
 * UA My Account and Settings changes.
 *
 * Each rule finds NDE elements with `selector` and changes them in `apply`.
 * UaAccountComponent runs every rule whenever the My Account or Settings page
 * changes (new section, list reloads, renewals, edit mode...), so a rule runs
 * many times on the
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
  /** CSS selector for the elements to change, searched inside <nde-account> or <nde-personal-info>. */
  selector: string;
  /** Changes one matched element. Must do nothing if it's already changed. */
  apply: (el: HTMLElement) => void;
}

/** Sets an element's text only if it differs, so the rule doesn't retrigger itself. */
export function setText(el: HTMLElement, text: string | null): void {
  if (text !== null && el.textContent !== text) el.textContent = text;
}

/**
 * Hides an element. Inline !important, because NDE's own classes (such as
 * flex-row) set display and would win over the hidden attribute.
 */
export function hide(el: HTMLElement): void {
  if (el.style.getPropertyValue('display') !== 'none') el.style.setProperty('display', 'none', 'important');
}

// --- Loan due lines: label without the date ----------------------------------

/**
 * "<label>: <date>[, <hour>]" at the start of a line, whatever the label says.
 * Group 1 is the label, group 2 the part to drop (": " + date + hour).
 * Date: 12/01/2026, 2026-12-01 or 01.12.2026. Hour: 23:59 or 11:59 PM.
 */
const LABEL_DATE = /^(\s*\S[^]*?)(:\s*\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}(?:,?\s*\d{1,2}:\d{2}(?:\s*[AP]M)?)?)/i;

/** Where the date to drop is in `text`, as [start, end), or null if there is none. */
function dateRange(text: string): [number, number] | null {
  const match = LABEL_DATE.exec(text);
  if (!match) return null;
  const start = match[1].length;
  return [start, start + match[2].length];
}

/**
 * Drops the date (and hour) after any label, keeping the label and anything
 * after the date, such as a fee:
 *   "Overdue: 12/01/2026, 23:59"               -> "Overdue"
 *   "Due Date: 12/20/2026"                     -> "Due Date"
 *   "Overdue: 12/01/2026. Potential fee: 5.00" -> "Overdue. Potential fee: 5.00"
 * Returns null for text with no date after a label (including already changed text).
 */
export function stripOverdueDate(text: string): string | null {
  const range = dateRange(text);
  if (!range) return null;
  return (text.slice(0, range[0]) + text.slice(range[1])).trim();
}

/**
 * Drops the date from a due line in place. The date is found in the line's
 * whole text, since NDE can split it across several text nodes, and only
 * those characters are removed from the text nodes. Elements inside the line,
 * such as NDE's "When should I return this?" link, are kept: setting
 * textContent would delete them.
 */
export function stripDateInPlace(el: HTMLElement): void {
  const nodes: Text[] = [];
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);

  const range = dateRange(nodes.map(n => n.data).join(''));
  if (!range) return; // no date, or already changed
  const [start, end] = range;

  let offset = 0;
  for (const node of nodes) {
    const from = Math.max(start - offset, 0);
    const to = Math.min(end - offset, node.data.length);
    offset += node.data.length;
    if (from < to) node.data = node.data.slice(0, from) + node.data.slice(to);
  }
}

// --- The rules ---------------------------------------------------------------

export const ACCOUNT_RULES: AccountRule[] = [
  {
    // NDE writes the whole line into one <span> as
    //   label + ': ' + date [+ ', ' + hour] [+ '. Potential fee: X']
    // so CSS can't hide just the date. Whatever the label says
    // ("Overdue", "Due Date", ...), only the label is kept. The line can
    // also hold a link ("When should I return this?"), so only the text is
    // edited, never the whole span.
    description: 'Loan due lines on the Overview Loans card show just their label, without the date',
    selector: 'nde-loans-overview .item-details > span', // Overview page, Loans card
    apply: stripDateInPlace,
  },
  {
    // Same line, same format, on each item of the Loans page.
    description: 'Loan due lines on the Loans page items show just their label, without the date',
    selector: 'nde-loan-item [data-qa="loans-item-due-indication"] > span', // Loans page, each item
    apply: stripDateInPlace,
  },
  {
    // Settings page, "Personal settings" card.
    description: 'Settings: no "Update login credentials" button',
    selector: 'nde-personal-settings [data-qa="settings-update-login-btn"]',
    apply: hide,
  },
  {
    // Settings page, "Personal details" card (view mode). The "|" between
    // the expiry date and the patron group is CSS on the expiry date: it's
    // removed in src/assets/css/custom.css.
    description: 'Settings: no patron group',
    selector: 'nde-personal-details-view [data-qa="nde.details.patron.group"]',
    apply: hide,
  },
  {
    // Settings page, "Personal details" card (edit mode). Read-only rather
    // than disabled, so the form still sends the unchanged address on save.
    // This only stops editing in the page: Alma itself still accepts changes.
    description: 'Settings: "My email" can\'t be edited',
    selector: 'nde-personal-details-edit [data-qa="nui.details.mailing"] input',
    apply: el => {
      const input = el as HTMLInputElement;
      if (!input.readOnly) input.readOnly = true;
    },
  },
];
