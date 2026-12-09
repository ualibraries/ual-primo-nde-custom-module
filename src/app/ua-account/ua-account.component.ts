import { Component, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { ACCOUNT_RULES, AccountRule } from './account-rules';

/**
 * UA Account
 * Applies all of our My Account changes. The changes themselves are rules
 * in account-rules.ts: add new ones there, not here.
 *
 * Hook: 'nde-account-top' - inside <nde-account>, which wraps every My
 *   Account section (Overview, Loans, Requests, Fines...) through its
 *   router outlet. One instance covers the whole account area.
 *
 * NDE components re-render their content whenever their data changes, which
 * would undo a one-time edit. So this component watches <nde-account> with
 * a MutationObserver and runs the rules again after every change.
 */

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
    const root = self.closest('nde-account') ?? self.parentElement;
    if (!root) return;

    applyRules(root);
    this.observer = new MutationObserver(() => applyRules(root));
    this.observer.observe(root, { childList: true, subtree: true, characterData: true });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
