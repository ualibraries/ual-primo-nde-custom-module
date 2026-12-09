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

  it('leaves other lines alone', () => {
    expect(stripOverdueDate('Due Date: 12/20/2026')).toBeNull();
    expect(stripOverdueDate('Overdue')).toBeNull();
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

  it('changes overdue lines on the Loans and Overview pages, and nothing else', () => {
    const root = accountPage();
    applyRules(root);
    const spans = Array.from(root.querySelectorAll('span')).map(s => s.textContent);
    expect(spans).toEqual(['Overdue', 'Due Date: 12/20/2026', 'Overdue']);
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
