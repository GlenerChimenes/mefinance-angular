import { Component, OnInit, inject, signal } from '@angular/core';
import { AccessLog } from '../../core/models/access-log.models';
import { AccessLogService } from '../../core/services/access-log.service';

@Component({
    selector: 'app-access-logs',
    standalone: true,
    imports: [],
    template: `
    <section class="container page-head">
      <div>
        <span class="eyebrow">Administração</span>
        <h1>Últimos acessos</h1>
        <p>Visualize os acessos dos usuários ao sistema.</p>
      </div>

      <button class="btn btn-primary" (click)="carregarPagina(paginaAtual())">
        Atualizar
      </button>
    </section>

    <section class="container">
      <article class="card table-card">
        <div class="toolbar">
          <div>
            <h2>Acessos recentes</h2>
            <small>
              {{ total() }} registro(s) encontrados
            </small>
          </div>

          <div class="page-size-info">
            {{ tamanhoPagina }} registros por página
          </div>
        </div>

        @if (loading()) {
          <div class="empty">Carregando acessos...</div>
        } @else if (logs().length === 0) {
          <div class="empty">Nenhum acesso encontrado.</div>
        } @else {
          <div class="table">
            <div class="row header">
              <span>Usuário</span>
              <span>E-mail</span>
              <span>Data/Hora</span>
              <span>IP</span>
              <span>Navegador</span>
            </div>

            @for (log of logs(); track $index) {
              <div class="row">
                <span>
                  <strong>{{ log.nome || 'Sem nome' }}</strong>
                  <small>ID #{{ log.id }}</small>
                </span>

                <span>{{ log.email || '-' }}</span>

                <span>{{ formatarDataHora(log.dataAcesso) }}</span>

                <span class="ip-cell" [title]="log.ip || '-'">
                  {{ simplificarIp(log.ip) }}
                </span>

                <span class="user-agent" [title]="log.userAgent || '-'">
                  {{ simplificarUserAgent(log.userAgent) }}
                </span>
              </div>
            }
          </div>

          <div class="pagination">
            <button
              type="button"
              class="page-arrow"
              (click)="voltarPagina()"
              [disabled]="paginaAtual() === 0 || loading()"
              title="Página anterior"
            >
              ←
            </button>

            <div class="page-info">
              <strong>Página {{ paginaAtual() + 1 }}</strong>
              <span>de {{ totalPaginas() || 1 }}</span>
              <small>{{ tamanhoPagina }} registros por página</small>
            </div>

            <button
              type="button"
              class="page-arrow"
              (click)="avancarPagina()"
              [disabled]="paginaAtual() + 1 >= totalPaginas() || loading()"
              title="Próxima página"
            >
              →
            </button>
          </div>
        }
      </article>
    </section>
  `,
    styles: [`
    .page-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 24px;
    }

    .eyebrow {
      text-transform: uppercase;
      letter-spacing: .14em;
      color: #2563eb;
      font-weight: 900;
      font-size: 12px;
    }

    h1 {
      font-size: 42px;
      margin: 8px 0 6px;
    }

    p {
      margin: 0;
      color: var(--muted);
    }

    .table-card {
      padding: 24px;
    }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 18px;
    }

    .toolbar h2 {
      margin: 0;
    }

    .toolbar small {
      color: var(--muted);
    }

    .page-size-info {
      padding: 8px 12px;
      border-radius: 999px;
      background: #eff6ff;
      color: #2563eb;
      font-size: 13px;
      font-weight: 800;
      white-space: nowrap;
    }

    .table {
      width: 100%;
      display: block;
      overflow-x: auto;
    }

    .row {
      display: grid;
      grid-template-columns: minmax(180px, 1.2fr) minmax(220px, 1.3fr) 160px 130px minmax(220px, 1.4fr);
      gap: 14px;
      align-items: center;
      padding: 14px 0;
      border-bottom: 1px solid var(--border);
      min-width: 980px;
    }

    .row.header {
      color: var(--muted);
      font-size: 12px;
      font-weight: 900;
      text-transform: uppercase;
    }

    .row strong {
      display: block;
    }

    .row small {
      display: block;
      color: var(--muted);
      margin-top: 4px;
    }

    .user-agent {
      color: #475569;
      font-size: 13px;
      line-height: 1.4;
    }

    .ip-cell {
      display: block;
      max-width: 130px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
      margin-top: 24px;
    }

    .page-arrow {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: #ffffff;
      color: #2563eb;
      font-size: 24px;
      font-weight: 900;
      cursor: pointer;
      display: grid;
      place-items: center;
      transition: .2s ease;
    }

    .page-arrow:hover:not(:disabled) {
      background: #2563eb;
      color: #ffffff;
      transform: translateY(-1px);
    }

    .page-arrow:disabled {
      opacity: .35;
      cursor: not-allowed;
    }

    .page-info {
      display: grid;
      justify-items: center;
      gap: 2px;
      min-width: 180px;
      color: #0f172a;
    }

    .page-info span,
    .page-info small {
      color: var(--muted);
      font-size: 13px;
    }

    @media (max-width: 800px) {
      .page-head {
        display: block;
      }

      .page-head .btn {
        margin-top: 16px;
      }

      .toolbar {
        display: block;
      }

      .page-size-info {
        display: inline-block;
        margin-top: 12px;
      }

      h1 {
        font-size: 34px;
      }
    }
  `]
})
export class AccessLogsComponent implements OnInit {
    private readonly service = inject(AccessLogService);

    readonly tamanhoPagina = 20;

    loading = signal(false);
    logs = signal<AccessLog[]>([]);
    total = signal(0);
    paginaAtual = signal(0);
    totalPaginas = signal(0);

    ngOnInit(): void {
        this.carregarPagina(0);
    }

    carregarPagina(pagina: number): void {
        this.loading.set(true);

        this.service.listar(pagina, this.tamanhoPagina).subscribe({
            next: page => {
                this.logs.set(page.content ?? []);
                this.total.set(page.totalElements ?? 0);
                this.totalPaginas.set(page.totalPages ?? 0);
                this.paginaAtual.set(page.number ?? pagina);
            },
            error: error => {
                console.error('Erro ao carregar acessos:', error);
                this.logs.set([]);
                this.total.set(0);
                this.totalPaginas.set(0);
            },
            complete: () => this.loading.set(false)
        });
    }

    voltarPagina(): void {
        const paginaAnterior = this.paginaAtual() - 1;

        if (paginaAnterior < 0) {
            return;
        }

        this.carregarPagina(paginaAnterior);
    }

    avancarPagina(): void {
        const proximaPagina = this.paginaAtual() + 1;

        if (proximaPagina >= this.totalPaginas()) {
            return;
        }

        this.carregarPagina(proximaPagina);
    }

    formatarDataHora(data?: string): string {
        if (!data) {
            return '-';
        }

        if (data.includes('/')) {
            return data;
        }

        const date = new Date(data);

        return new Intl.DateTimeFormat('pt-BR', {
            dateStyle: 'short',
            timeStyle: 'medium'
        }).format(date);
    }

    simplificarIp(ip?: string): string {
        if (!ip) {
            return '-';
        }

        if (ip.includes(':')) {
            return ip.slice(0, 18) + '...';
        }

        return ip;
    }

    simplificarUserAgent(userAgent?: string): string {
        if (!userAgent) {
            return '-';
        }

        if (userAgent.includes('Edg')) {
            return 'Microsoft Edge';
        }

        if (userAgent.includes('Chrome')) {
            return 'Chrome / Chromium';
        }

        if (userAgent.includes('Firefox')) {
            return 'Firefox';
        }

        if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
            return 'Safari';
        }

        return userAgent.slice(0, 80);
    }
}