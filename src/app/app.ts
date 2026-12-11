import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from './auth.service';

type Alert = { id: string; initials: string; name: string; detail: string; amount: number; time: string; score: number; status: 'Review' | 'Blocked' | 'Cleared'; color: string };

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css', './crossbar.css']
})
export class App {
  isAuthenticated = signal(false);
  username = '';
  password = '';
  showPassword = false;
  loginError = signal('');
  loginPending = signal(false);
  authenticatedUsername = signal('admin');
  userInitials = signal('AD');
  activeNav = 'Overview';
  activeFilter = 'All alerts';
  search = '';
  range = 'Last 24 hours';
  notificationOpen = false;
  toast = '';
  alerts: Alert[] = [
    { id: 'TXN-847291', initials: 'JM', name: 'James Mitchell', detail: 'Unusual location · New York, US', amount: 4820.00, time: '2 min ago', score: 98, status: 'Review', color: 'coral' },
    { id: 'TXN-847285', initials: 'SC', name: 'Sarah Chen', detail: 'Velocity check · 6 transactions / 2 min', amount: 1249.50, time: '8 min ago', score: 94, status: 'Blocked', color: 'lavender' },
    { id: 'TXN-847263', initials: 'RA', name: 'Robert Anderson', detail: 'Unusual device · Android / Lagos, NG', amount: 8750.00, time: '14 min ago', score: 89, status: 'Review', color: 'mint' },
    { id: 'TXN-847251', initials: 'EW', name: 'Emily Wilson', detail: 'Card-not-present · First-time merchant', amount: 362.80, time: '21 min ago', score: 76, status: 'Cleared', color: 'gold' },
    { id: 'TXN-847240', initials: 'DK', name: 'David Kim', detail: 'Account takeover · Password reset', amount: 2100.00, time: '33 min ago', score: 92, status: 'Blocked', color: 'blue' }
  ];
  filters = ['All alerts', 'Review', 'Blocked', 'Cleared'];
  navGroups = [
    { label: 'WORKSPACE', items: [{ icon: '⌂', label: 'Overview' }, { icon: '◉', label: 'Transactions', badge: '' }, { icon: '⚑', label: 'Alerts', badge: '12' }, { icon: '◎', label: 'Customers' }] },
    { label: 'INTELLIGENCE', items: [{ icon: '⌁', label: 'Analytics' }, { icon: '✣', label: 'AI Models' }, { icon: '▤', label: 'Reports' }] }
  ];

  constructor(private readonly auth: AuthService) {
    this.isAuthenticated.set(this.auth.isAuthenticated());
  }

  get filteredAlerts(): Alert[] {
    const query = this.search.trim().toLowerCase();
    return this.alerts.filter(alert => (this.activeFilter === 'All alerts' || alert.status === this.activeFilter) && (!query || `${alert.name} ${alert.id} ${alert.detail}`.toLowerCase().includes(query)));
  }

  setFilter(filter: string): void { this.activeFilter = filter; }
  setNav(label: string): void { this.activeNav = label; }
  login(): void {
    if (this.loginPending()) return;
    this.loginError.set('');
    this.loginPending.set(true);
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: response => {
        this.authenticatedUsername.set(response.user.username);
        this.userInitials.set(response.user.username.slice(0, 2).toUpperCase());
        this.password = '';
        this.loginPending.set(false);
        this.isAuthenticated.set(true);
      },
      error: (error: unknown) => {
        this.loginError.set(error instanceof Error ? error.message : 'Unable to sign in. Check that the API is running and try again.');
        this.loginPending.set(false);
      }
    });
  }
  logout(): void {
    this.auth.logout();
    this.isAuthenticated.set(false);
    this.username = '';
    this.password = '';
    this.authenticatedUsername.set('admin');
    this.userInitials.set('AD');
    this.activeNav = 'Overview';
  }
  decide(alert: Alert, status: Alert['status']): void {
    alert.status = status;
    this.toast = `${alert.id} marked ${status.toLowerCase()}`;
    window.setTimeout(() => this.toast = '', 2600);
  }
  exportReport(): void {
    const rows = [['Transaction', 'Customer', 'Amount', 'Risk score', 'Status'], ...this.filteredAlerts.map(a => [a.id, a.name, a.amount.toFixed(2), String(a.score), a.status])];
    const csv = rows.map(row => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); link.download = 'fraud-alerts.csv'; link.click(); URL.revokeObjectURL(link.href);
    this.toast = 'Report exported'; window.setTimeout(() => this.toast = '', 2600);
  }
}
