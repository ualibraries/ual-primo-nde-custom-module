import { UaExternalSearchComponent } from '../ua-external-search/ua-external-search.component';
import { UaAccountComponent } from '../ua-account/ua-account.component';

// Left side: the NDE hook (an existing NDE element name + -before / -after / -top / -bottom).
// Right side: your component. Each hook can hold one component.
export const selectorComponentMap = new Map<string, any>([
  // "External search" filter group (Google Scholar, WorldCat) inside the filters panel
  ['nde-search-filters-side-nav-top', UaExternalSearchComponent],
  // My Account changes (rules in ua-account/account-rules.ts), all sections
  ['nde-account-top', UaAccountComponent],
  // Settings page changes (same rules file): it's a separate route, outside nde-account
  ['nde-personal-info-top', UaAccountComponent],
]);
