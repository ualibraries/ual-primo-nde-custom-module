import { stripOverdueDate } from './account-rules';
import { applyRules } from './ua-account.component';

describe('stripOverdueDate', () => {
  it('drops the date and hour from an overdue line', () => {
    expect(stripOverdueDate('Overdue: 12/01/2026, 23:59')).toBe('Overdue');
    expect(stripOverdueDate('Overdue: 12/01/2026')).toBe('Overdue');
  });

  it('keeps a potential fee', () => {
    expect(stripOverdueDate('Overdue: 12/01/2026. Potential fee: 5.00')).toBe('Overdue. Potential fee: 5.00');
  });

  it('drops the date after any label', () => {
    expect(stripOverdueDate('Due Date: 12/20/2026')).toBe('Due Date');
    expect(stripOverdueDate('Recalled - due: 2026-12-20, 11:59 PM')).toBe('Recalled - due');
    expect(stripOverdueDate('  Overdue since: 01.12.2026  ')).toBe('Overdue since');
  });

  it('leaves lines without a date alone', () => {
    expect(stripOverdueDate('Overdue')).toBeNull();
    expect(stripOverdueDate('Overdue. Potential fee: 5.00')).toBeNull();
    expect(stripOverdueDate('A title')).toBeNull();
  });
});

describe('applyRules', () => {
  function accountPage(): HTMLElement {
    const root = document.createElement('nde-account');
    root.innerHTML = `
      <nde-loan-item>
        <div data-qa="loans-item-due-indication"><span>Overdue: 12/01/2026, 23:59</span></div>
      </nde-loan-item>
      <nde-loan-item>
        <div data-qa="loans-item-due-indication"><span>Due Date: 12/20/2026</span></div>
      </nde-loan-item>
      <nde-loans-overview>
        <a class="item-details"><h3>A title</h3><span>Overdue: 12/01/2026</span></a>
      </nde-loans-overview>`;
    return root;
  }

  it('drops the date from due lines on the Loans page items and the Overview Loans card', () => {
    const root = accountPage();
    applyRules(root);
    const spans = Array.from(root.querySelectorAll('span')).map(s => s.textContent);
    expect(spans).toEqual(['Overdue', 'Due Date', 'Overdue']);
    expect(root.querySelector('h3')!.textContent).toBe('A title');
  });

  it('keeps a link inside a due line, and leaves it alone on a second run', () => {
    const root = document.createElement('nde-account');
    root.innerHTML = `
      <nde-loan-item>
        <div data-qa="loans-item-due-indication"><span>Overdue: 12/01/2026, 23:59 <a href="#">When should I return this?</a></span></div>
      </nde-loan-item>`;
    applyRules(root);
    // The component re-runs rules after every change: a second run must change nothing.
    applyRules(root);
    const span = root.querySelector('span')!;
    expect(span.querySelector('a')?.textContent).toBe('When should I return this?');
    expect(span.textContent).toBe('Overdue When should I return this?');
  });

  it('drops a date that NDE split across several text nodes', () => {
    const root = document.createElement('nde-account');
    root.innerHTML = `<nde-loans-overview><a class="item-details"><h3>A title</h3><span></span></a></nde-loans-overview>`;
    const span = root.querySelector('span')!;
    // As Angular renders "{{ label }}: <!--if-->{{ date }}, {{ hour }} <a>...</a>"
    span.append('Overdue', ': ', document.createComment(''), '12/01/2026', ', 23:59', ' ');
    const link = document.createElement('a');
    link.textContent = 'When should I return this?';
    span.append(link);

    applyRules(root);
    // The component re-runs rules after every change: a second run must change nothing.
    applyRules(root);
    expect(span.textContent).toBe('Overdue When should I return this?');
    expect(span.querySelector('a')).toBe(link);
    expect(root.querySelector('h3')!.textContent).toBe('A title');
  });

  it('keeps going when one rule throws', () => {
    const root = accountPage();
    spyOn(console, 'error');
    applyRules(root, [
      { description: 'broken', selector: 'span', apply: () => { throw new Error('boom'); } },
      { description: 'works', selector: 'h3', apply: el => (el.textContent = 'changed') },
    ]);
    expect(root.querySelector('h3')!.textContent).toBe('changed');
    expect(console.error).toHaveBeenCalled();
  });
});

describe('Settings page rules', () => {
  // Trimmed from NDE's templates for <nde-personal-info> (/nde/settings).
  function settingsPage(): HTMLElement {
    const root = document.createElement('nde-personal-info');
    root.innerHTML = `
      <nde-personal-details-view>
        <div class="flex-row user-Expiration-date-and-patron-group">
          <div data-qa="nde.details.patron.expirydate" class="flex-row user-Expiration-date">Expires 06/30/2027</div>
          <div data-qa="nde.details.patron.group" class="flex-row">Undergraduate</div>
        </div>
        <div data-qa="nui.details.mailing" class="flex-row"><span class="user-email">wildcat@arizona.edu</span></div>
      </nde-personal-details-view>
      <nde-personal-details-edit>
        <div data-qa="nui.details.mailing"><input formcontrolname="email" value="wildcat@arizona.edu"></div>
        <div data-qa="nui.details.phoneNumberSection"><input formcontrolname="phone" value="520-555-0100"></div>
      </nde-personal-details-edit>
      <nde-personal-settings>
        <button data-qa="settings-update-login-btn">Update login credentials</button>
        <mat-slide-toggle data-qa="use_extend_session_toggle"></mat-slide-toggle>
      </nde-personal-settings>`;
    document.body.appendChild(root); // so getComputedStyle works
    return root;
  }

  const isHidden = (root: HTMLElement, selector: string) =>
    getComputedStyle(root.querySelector(selector)!).display === 'none';

  let root: HTMLElement;
  beforeEach(() => {
    root = settingsPage();
    applyRules(root);
  });
  afterEach(() => root.remove());

  it('hides the "Update login credentials" button and nothing else in the card', () => {
    expect(isHidden(root, '[data-qa="settings-update-login-btn"]')).toBeTrue();
    expect(isHidden(root, '[data-qa="use_extend_session_toggle"]')).toBeFalse();
  });

  it('hides the patron group but keeps the expiry date', () => {
    expect(isHidden(root, '[data-qa="nde.details.patron.group"]')).toBeTrue();
    expect(isHidden(root, '[data-qa="nde.details.patron.expirydate"]')).toBeFalse();
  });

  it('makes "My email" read-only in edit mode, and only that field', () => {
    const email = root.querySelector<HTMLInputElement>('nde-personal-details-edit input[formcontrolname="email"]')!;
    const phone = root.querySelector<HTMLInputElement>('nde-personal-details-edit input[formcontrolname="phone"]')!;
    expect(email.readOnly).toBeTrue();
    expect(email.value).toBe('wildcat@arizona.edu');
    expect(phone.readOnly).toBeFalse();
  });

  it('keeps the email visible in view mode', () => {
    expect(isHidden(root, 'nde-personal-details-view [data-qa="nui.details.mailing"]')).toBeFalse();
  });

  it('changes nothing when run again, so the MutationObserver does not loop', () => {
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver(records => changes.push(...records));
    observer.observe(root, { attributes: true, childList: true, subtree: true, characterData: true });
    applyRules(root);
    changes.push(...observer.takeRecords());
    observer.disconnect();
    expect(changes).toEqual([]);
  });
});
