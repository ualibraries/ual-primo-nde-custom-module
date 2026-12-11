import { Component, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { ACCOUNT_RULES, AccountRule } from './account-rules';

/**
 * UA Account
 * Applies all of our My Account and Settings changes. The changes themselves
 * are rules in account-rules.ts: add new ones there, not here.
 *
 * Hooks (one instance per page; ROOTS lists the elements it watches):
 * - 'nde-account-top': inside <nde-account>, which wraps every My Account
 *   section (Overview, Loans, Requests, Fines...) through its router outlet.
 * - 'nde-personal-info-top': inside <nde-personal-info>, the Settings page
 *   (/nde/settings). It's its own route, outside <nde-account>.
 *
 * NDE components re-render their content whenever their data changes, which
 * would undo a one-time edit. So this component watches its root with a
 * MutationObserver and runs the rules again after every change.
 */

/** The NDE elements this component can be placed in, one per hook. */
const ROOTS = 'nde-account, nde-personal-info';

/** Runs every rule on the matching elements under `root`. Exported for testing. */
export function applyRules(root: ParentNode, rules: AccountRule[] = ACCOUNT_RULES): void {
  for (const rule of rules) {
    root.querySelectorAll<HTMLElement>(rule.selector).forEach(el => {
      try {
        rule.apply(el);
      } catch (e) {
        // One broken rule (e.g. after an NDE release) shouldn't stop the others.
        console.error(`UA account rule failed: ${rule.description}`, e);
      }
    });
  }
}

@Component({
  selector: 'ua-account',
  standalone: true,
  template: '',
  styles: [':host { display: none; }'],
})
export class UaAccountComponent implements OnInit, OnDestroy {
  private el = inject(ElementRef<HTMLElement>);
  private observer?: MutationObserver;

  ngOnInit(): void {
    const self: HTMLElement = this.el.nativeElement;
    const root = self.closest(ROOTS) ?? self.parentElement;
    if (!root) return;

    applyRules(root);
    this.observer = new MutationObserver(() => applyRules(root));
    this.observer.observe(root, { childList: true, subtree: true, characterData: true });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
