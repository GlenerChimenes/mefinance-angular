import { Routes } from '@angular/router';
import { authGuard } from './core/services/auth.guard';
import { LoginComponent } from './pages/login/login.component';
import { ShellComponent } from './layout/shell.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ExpensesComponent } from './pages/expenses/expenses.component';
import { RegisterComponent } from './pages/register/register.component';
import { ExpenseSearchComponent } from './pages/expense-search/expense-search.component';
import { ReplicateExpensesComponent } from './pages/replicate-expenses/replicate-expenses.component';
import { AccessLogsComponent } from './pages/access-logs/access-logs.component';
import { adminGuard } from './core/services/admin.guard';
import { ExpenseAnalysisComponent } from './pages/expense-analysis/expense-analysis.component';
import { InvoiceAnalysisComponent } from './pages/invoice-analysis/invoice-analysis.component';
import { AnnualExpenseAnalysisComponent } from './pages/annual-expense-analysis/annual-expense-analysis.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'cadastro', component: RegisterComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'gastos', component: ExpensesComponent },
      { path: 'ver-gastos', component: ExpenseSearchComponent },
      { path: 'replicar-gastos', component: ReplicateExpensesComponent },
      { path: 'analise-gastos', component: ExpenseAnalysisComponent },
      { path: 'analise-anual', component: AnnualExpenseAnalysisComponent },
      { path: 'analise-fatura', component: InvoiceAnalysisComponent },
      {
            path: 'ultimos-acessos',
            component: AccessLogsComponent,
            canActivate: [adminGuard]
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
