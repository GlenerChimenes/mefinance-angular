import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { AnaliseAnualGastos, AnaliseAnualMes, Categoria, Gasto } from '../../core/models/gasto.models';
import { CategoriaService } from '../../core/services/categoria.service';
import { GastoService } from '../../core/services/gasto.service';

@Component({
    selector: 'app-annual-expense-analysis',
    standalone: true,
    imports: [FormsModule, ReactiveFormsModule, CurrencyPipe],
    template: `
      <section class="container page-head">
        <div>
          <span class="eyebrow">Visão anual</span>
          <h1>Análise anual de gastos</h1>
          <p>Pesquise por descrição ou categoria e veja quanto foi gasto durante o ano.</p>
        </div>
      </section>

      <section class="container annual-page">
        <form class="card search-card" (ngSubmit)="pesquisar()">
          <div class="filter-intro">
            <span class="filter-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M7 2h2v2h6V2h2v2h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3V2Zm13 8H4v10h16V10ZM4 8h16V6H4v2Z"/>
              </svg>
            </span>
            <div>
              <strong>Pesquisar no ano</strong>
              <small>O filtro procura nos dois campos</small>
            </div>
          </div>

          <label class="field year-field">
            <span>Ano</span>
            <input
              type="number"
              name="ano"
              [(ngModel)]="anoSelecionado"
              min="2000"
              max="2100"
              required
            >
          </label>

          <label class="field term-field">
            <span>Descrição ou categoria</span>
            <div class="search-input">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m20.7 19.3-4.2-4.2a7.5 7.5 0 1 0-1.4 1.4l4.2 4.2 1.4-1.4ZM5 10.5a5.5 5.5 0 1 1 11 0 5.5 5.5 0 0 1-11 0Z"/>
              </svg>
              <input
                type="search"
                name="termo"
                [(ngModel)]="termo"
                placeholder="Ex.: Saúde, supermercado ou internet"
                autocomplete="off"
              >
            </div>
          </label>

          <button class="btn btn-primary search-button" type="submit" [disabled]="loading()">
            {{ loading() ? 'Pesquisando...' : 'Analisar ano' }}
          </button>
        </form>

        @if (erro()) {
          <div class="error-message" role="alert">{{ erro() }}</div>
        }

        @if (resultado(); as analise) {
          <section class="summary-grid">
            <article class="card kpi kpi-main">
              <span>Total {{ analise.termo ? 'filtrado' : 'do ano' }}</span>
              <strong>{{ analise.total | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</strong>
              <small>{{ resumoFiltro() }}</small>
            </article>

            <article class="card kpi">
              <span>Lançamentos encontrados</span>
              <strong>{{ analise.quantidade }}</strong>
              <small>Em {{ mesesComGastos() }} mês(es) de {{ analise.ano }}</small>
            </article>

            <article class="card kpi">
              <span>Mês com maior gasto</span>
              <strong>{{ maiorMes().total | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</strong>
              <small>{{ nomeMes(maiorMes().mes) }}</small>
            </article>
          </section>

          <article class="card chart-card">
            <div class="section-title">
              <div>
                <h2>Distribuição durante o ano</h2>
                <p>Valores mensais dos gastos encontrados em {{ analise.ano }}</p>
              </div>
              @if (analise.termo) {
                <span class="filter-badge">Filtro: {{ analise.termo }}</span>
              }
            </div>

            <div class="month-chart" role="img" [attr.aria-label]="'Gastos mensais de ' + analise.ano">
              @for (mes of analise.meses; track mes.mes) {
                <div class="month-column" [title]="tooltipMes(mes)">
                  <div class="bar-value">
                    @if (mes.total > 0) {
                      {{ valorCompacto(mes.total) }}
                    }
                  </div>
                  <div class="bar-track">
                    <div
                      class="bar"
                      [class.bar-empty]="mes.total === 0"
                      [style.height.%]="alturaBarra(mes.total)"
                    ></div>
                  </div>
                  <strong>{{ nomeMesCurto(mes.mes) }}</strong>
                  <small>{{ mes.quantidade }} gasto(s)</small>
                </div>
              }
            </div>
          </article>

          <article class="card results-card">
            <div class="section-title">
              <div>
                <h2>Lançamentos encontrados</h2>
                <p>Itens utilizados para calcular o total anual</p>
              </div>
              <span class="result-count">{{ analise.quantidade }} resultado(s)</span>
            </div>

            @if (analise.gastos.length === 0) {
              <div class="empty-state">
                <span class="empty-icon" aria-hidden="true">⌕</span>
                <h3>Nenhum gasto encontrado</h3>
                <p>Tente outro nome, categoria ou ano.</p>
              </div>
            } @else {
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Descrição</th>
                      <th>Categoria</th>
                      <th>Período</th>
                      <th>Vencimento</th>
                      <th>Situação</th>
                      <th class="value-column">Valor</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (gasto of analise.gastos; track gasto.id ?? $index) {
                      @if (linhaEditandoId() === gasto.id) {
                        <tr class="editing-row" [formGroup]="linhaForm">
                          <td>
                            <input
                              class="inline-control"
                              formControlName="descricao"
                              aria-label="Descrição"
                            >
                          </td>
                          <td>
                            <select
                              class="inline-control"
                              formControlName="idCategoria"
                              aria-label="Categoria"
                            >
                              <option [ngValue]="0">Sem categoria</option>
                              @for (categoria of categorias(); track categoria.id) {
                                <option [ngValue]="categoria.id">{{ categoria.nome }}</option>
                              }
                            </select>
                          </td>
                          <td>{{ periodoDaData(linhaForm.controls.dataVencimento.value) }}</td>
                          <td>
                            <input
                              class="inline-control"
                              formControlName="dataVencimento"
                              type="date"
                              aria-label="Data de vencimento"
                            >
                          </td>
                          <td>
                            <select class="inline-control" formControlName="situacao" aria-label="Situação">
                              <option value="PENDENTE">Pendente</option>
                              <option value="PAGO">Pago</option>
                              <option value="CANCELADO">Cancelado</option>
                            </select>
                          </td>
                          <td class="value-column">
                            <input
                              class="inline-control inline-money"
                              formControlName="valor"
                              type="number"
                              inputmode="decimal"
                              min="0.01"
                              step="0.01"
                              aria-label="Valor"
                            >
                          </td>
                          <td>
                            <div class="table-actions">
                              <button
                                type="button"
                                class="row-button save-button"
                                [disabled]="salvandoLinha()"
                                (click)="salvarLinha(gasto)"
                              >
                                {{ salvandoLinha() ? 'Salvando...' : 'Salvar' }}
                              </button>
                              <button
                                type="button"
                                class="row-button cancel-button"
                                [disabled]="salvandoLinha()"
                                (click)="cancelarEdicaoLinha()"
                              >
                                Cancelar
                              </button>
                            </div>
                          </td>
                        </tr>
                      } @else {
                      <tr>
                        <td><strong>{{ gasto.descricao }}</strong></td>
                        <td>{{ gasto.nomeCategoria || 'Sem categoria' }}</td>
                        <td>{{ formatarPeriodo(gasto.periodo) }}</td>
                        <td>{{ gasto.dataVencimento || '-' }}</td>
                        <td>
                          <span class="status" [class]="classeSituacao(gasto)">
                            {{ formatarSituacao(gasto.situacao) }}
                          </span>
                        </td>
                        <td class="value-column">
                          <strong>{{ gasto.valor | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</strong>
                        </td>
                        <td>
                          <button
                            type="button"
                            class="row-button edit-button"
                            (click)="editarLinha(gasto)"
                          >
                            Alterar
                          </button>
                        </td>
                      </tr>
                      }
                    }
                  </tbody>
                </table>
              </div>
            }
          </article>
        }
      </section>
    `,
    styles: [`
      .page-head { margin-bottom: 22px; }
      .eyebrow {
        color: #2563eb;
        font-size: 12px;
        font-weight: 900;
        letter-spacing: .14em;
        text-transform: uppercase;
      }
      h1 { margin: 8px 0 6px; font-size: 42px; }
      .page-head p, .section-title p { margin: 0; color: var(--muted); }
      .annual-page { display: grid; gap: 18px; }
      .search-card {
        display: grid;
        grid-template-columns: minmax(210px, .8fr) 130px minmax(310px, 1.6fr) 156px;
        align-items: end;
        gap: 14px;
        padding: 16px 18px;
      }
      .filter-intro { display: flex; align-items: center; gap: 11px; align-self: center; }
      .filter-intro strong, .filter-intro small { display: block; }
      .filter-intro small { margin-top: 3px; color: var(--muted); font-size: 12px; }
      .filter-icon {
        width: 42px;
        height: 42px;
        flex: 0 0 auto;
        display: grid;
        place-items: center;
        border-radius: 14px;
        color: #fff;
        background: linear-gradient(135deg, #2563eb, #7c3aed);
        box-shadow: 0 10px 22px rgba(37, 99, 235, .22);
      }
      .filter-icon svg { width: 20px; height: 20px; fill: currentColor; }
      .field { display: grid; gap: 6px; }
      .field > span { color: #475569; font-size: 13px; font-weight: 800; }
      .field input {
        width: 100%;
        min-height: 44px;
        padding: 10px 13px;
        border: 1px solid #dbe2ea;
        border-radius: 14px;
        background: #fff;
        color: #0f172a;
        font: inherit;
        outline: none;
      }
      .field input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99, 102, 241, .12); }
      .search-input { position: relative; }
      .search-input svg {
        position: absolute;
        top: 50%;
        left: 13px;
        width: 19px;
        height: 19px;
        fill: #64748b;
        transform: translateY(-50%);
        pointer-events: none;
      }
      .search-input input { padding-left: 41px; }
      .search-button { min-height: 44px; justify-content: center; border-radius: 14px; }
      .error-message {
        padding: 13px 16px;
        border: 1px solid #fecaca;
        border-radius: 16px;
        background: #fef2f2;
        color: #991b1b;
        font-weight: 700;
      }
      .summary-grid { display: grid; grid-template-columns: 1.25fr 1fr 1fr; gap: 18px; }
      .kpi { padding: 22px; }
      .kpi-main { border: 1px solid #bfdbfe; background: linear-gradient(135deg, #eff6ff, #fff); }
      .kpi > span {
        color: var(--muted);
        font-size: 12px;
        font-weight: 900;
        letter-spacing: .04em;
        text-transform: uppercase;
      }
      .kpi strong { display: block; margin: 11px 0 8px; font-size: 28px; }
      .kpi small { color: var(--muted); }
      .chart-card, .results-card { padding: 24px; }
      .section-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 24px;
      }
      .section-title h2 { margin: 0 0 5px; font-size: 24px; }
      .filter-badge, .result-count {
        padding: 8px 12px;
        border-radius: 999px;
        background: #eef2ff;
        color: #4338ca;
        font-size: 12px;
        font-weight: 900;
      }
      .month-chart {
        display: grid;
        grid-template-columns: repeat(12, minmax(50px, 1fr));
        align-items: end;
        gap: 10px;
        min-width: 780px;
        padding-top: 8px;
      }
      .chart-card { overflow-x: auto; }
      .month-column { display: grid; grid-template-rows: 22px 170px auto auto; gap: 7px; text-align: center; }
      .bar-value { color: #475569; font-size: 10px; font-weight: 800; white-space: nowrap; }
      .bar-track {
        height: 170px;
        display: flex;
        align-items: flex-end;
        padding: 0 5px;
        border-bottom: 1px solid #dbe2ea;
        background: repeating-linear-gradient(to top, transparent 0, transparent 41px, #eef2f7 42px);
      }
      .bar {
        width: 100%;
        min-height: 5px;
        border-radius: 8px 8px 3px 3px;
        background: linear-gradient(180deg, #7c3aed, #2563eb);
        box-shadow: 0 8px 18px rgba(37, 99, 235, .18);
        transition: height .25s ease;
      }
      .bar-empty { height: 4px !important; min-height: 4px; background: #e2e8f0; box-shadow: none; }
      .month-column > strong { color: #334155; font-size: 12px; text-transform: uppercase; }
      .month-column > small { color: var(--muted); font-size: 10px; white-space: nowrap; }
      .table-wrap { overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; min-width: 1020px; }
      th {
        padding: 12px 10px;
        border-bottom: 1px solid #e2e8f0;
        color: #64748b;
        font-size: 11px;
        letter-spacing: .04em;
        text-align: left;
        text-transform: uppercase;
      }
      td { padding: 15px 10px; border-bottom: 1px solid #eef2f7; color: #334155; }
      tbody tr:last-child td { border-bottom: 0; }
      tbody tr:hover { background: #f8fafc; }
      .value-column { text-align: right; white-space: nowrap; }
      .editing-row { background: linear-gradient(135deg, #f8faff, #fff); }
      .inline-control {
        width: 100%;
        min-width: 110px;
        min-height: 38px;
        padding: 8px 9px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        background: #fff;
        color: #0f172a;
        font: inherit;
        outline: none;
      }
      .inline-control:focus {
        border-color: #6366f1;
        box-shadow: 0 0 0 3px rgba(99, 102, 241, .12);
      }
      .inline-money { min-width: 105px; text-align: right; font-weight: 800; }
      .table-actions { display: flex; gap: 7px; }
      .row-button {
        min-height: 34px;
        padding: 7px 11px;
        border: 0;
        border-radius: 10px;
        font-weight: 800;
        cursor: pointer;
      }
      .row-button:disabled { opacity: .65; cursor: wait; }
      .edit-button { background: #eef2ff; color: #4338ca; }
      .save-button { background: #dbeafe; color: #1d4ed8; }
      .cancel-button { background: #f1f5f9; color: #475569; }
      .status {
        display: inline-flex;
        padding: 6px 9px;
        border-radius: 999px;
        background: #f1f5f9;
        color: #475569;
        font-size: 11px;
        font-weight: 900;
      }
      .status-pago { background: #dcfce7; color: #166534; }
      .status-pendente { background: #fef3c7; color: #92400e; }
      .status-cancelado { background: #fee2e2; color: #991b1b; }
      .empty-state { padding: 48px 20px; text-align: center; }
      .empty-icon {
        width: 54px;
        height: 54px;
        margin: 0 auto 12px;
        display: grid;
        place-items: center;
        border-radius: 18px;
        background: #eef2ff;
        color: #4f46e5;
        font-size: 28px;
      }
      .empty-state h3 { margin: 0 0 6px; }
      .empty-state p { margin: 0; color: var(--muted); }
      @media (max-width: 1080px) {
        .search-card { grid-template-columns: 150px minmax(260px, 1fr) 150px; }
        .filter-intro { grid-column: 1 / -1; }
      }
      @media (max-width: 760px) {
        h1 { font-size: 34px; }
        .search-card, .summary-grid { grid-template-columns: 1fr; }
        .filter-intro { grid-column: auto; }
        .search-button { width: 100%; }
        .section-title { align-items: flex-start; flex-direction: column; }
        .chart-card, .results-card { padding: 18px; }
      }
    `]
})
export class AnnualExpenseAnalysisComponent implements OnInit {
    private readonly gastoService = inject(GastoService);
    private readonly categoriaService = inject(CategoriaService);
    private readonly fb = inject(FormBuilder);

    anoSelecionado = new Date().getFullYear();
    termo = '';
    loading = signal(false);
    erro = signal('');
    resultado = signal<AnaliseAnualGastos | null>(null);
    categorias = signal<Categoria[]>([]);
    linhaEditandoId = signal<number | null>(null);
    salvandoLinha = signal(false);

    linhaForm = this.fb.nonNullable.group({
        descricao: ['', Validators.required],
        valor: [0, [Validators.required, Validators.min(0.01)]],
        dataVencimento: ['', Validators.required],
        situacao: ['PENDENTE', Validators.required],
        idCategoria: [0]
    });

    mesesComGastos = computed(() =>
        this.resultado()?.meses.filter(mes => mes.quantidade > 0).length ?? 0
    );

    maiorMes = computed<AnaliseAnualMes>(() => {
        const meses = this.resultado()?.meses ?? [];
        return meses.reduce(
            (maior, mes) => mes.total > maior.total ? mes : maior,
            { mes: 1, total: 0, quantidade: 0 }
        );
    });

    private readonly nomesMeses = [
        'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
        'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
    ];

    ngOnInit(): void {
        this.carregarCategorias();
        this.pesquisar();
    }

    pesquisar(): void {
        const ano = Number(this.anoSelecionado);
        if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) {
            this.erro.set('Informe um ano válido entre 2000 e 2100.');
            return;
        }

        this.loading.set(true);
        this.erro.set('');

        this.gastoService.analisarAno(ano, this.termo)
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: resultado => this.resultado.set(resultado),
                error: error => {
                    console.error('Erro ao carregar análise anual:', error);
                    this.erro.set(
                        error?.error?.message
                        ?? error?.error?.error
                        ?? 'Não foi possível carregar a análise anual de gastos.'
                    );
                }
            });
    }

    resumoFiltro(): string {
        const analise = this.resultado();
        if (!analise) {
            return '';
        }
        return analise.termo
            ? `Pesquisa por “${analise.termo}” em ${analise.ano}`
            : `Todos os gastos de ${analise.ano}`;
    }

    nomeMes(mes: number): string {
        return this.nomesMeses[mes - 1] ?? '-';
    }

    nomeMesCurto(mes: number): string {
        return this.nomeMes(mes).slice(0, 3);
    }

    alturaBarra(valor: number): number {
        const maior = Math.max(...(this.resultado()?.meses.map(mes => Number(mes.total)) ?? [0]), 0);
        if (maior === 0 || valor === 0) {
            return 0;
        }
        return Math.max((Number(valor) / maior) * 100, 5);
    }

    valorCompacto(valor: number): string {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            notation: 'compact',
            maximumFractionDigits: 1
        }).format(Number(valor));
    }

    tooltipMes(mes: AnaliseAnualMes): string {
        const valor = new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(Number(mes.total));
        return `${this.nomeMes(mes.mes)}: ${valor} em ${mes.quantidade} gasto(s)`;
    }

    formatarPeriodo(periodo?: number): string {
        if (!periodo) {
            return '-';
        }
        const texto = String(periodo).padStart(6, '0');
        return `${texto.slice(4, 6)}/${texto.slice(0, 4)}`;
    }

    periodoDaData(data: string): string {
        if (!data) {
            return '-';
        }
        const [ano, mes] = data.split('-');
        return `${mes}/${ano}`;
    }

    formatarSituacao(situacao?: string): string {
        if (!situacao) {
            return '-';
        }
        return situacao.charAt(0) + situacao.slice(1).toLowerCase();
    }

    classeSituacao(gasto: Gasto): string {
        return `status status-${String(gasto.situacao || '').toLowerCase()}`;
    }

    editarLinha(gasto: Gasto): void {
        if (!gasto.id) {
            return;
        }

        this.erro.set('');
        this.linhaEditandoId.set(gasto.id);
        this.linhaForm.reset({
            descricao: gasto.descricao ?? '',
            valor: Number(gasto.valor ?? 0),
            dataVencimento: this.dataParaInput(gasto.dataVencimento),
            situacao: gasto.situacao || 'PENDENTE',
            idCategoria: gasto.idCategoria ?? 0
        });
    }

    salvarLinha(gasto: Gasto): void {
        if (!gasto.id || this.linhaForm.invalid) {
            this.linhaForm.markAllAsTouched();
            this.erro.set('Preencha a descrição, o valor e o vencimento corretamente.');
            return;
        }

        const valores = this.linhaForm.getRawValue();
        const payload: Gasto = {
            ...gasto,
            descricao: valores.descricao.trim(),
            valor: Number(valores.valor),
            dataVencimento: this.formatarDataParaBackend(valores.dataVencimento),
            periodo: this.converterDataParaPeriodo(valores.dataVencimento),
            situacao: valores.situacao,
            idCategoria: valores.idCategoria || undefined
        };

        this.salvandoLinha.set(true);
        this.erro.set('');

        this.gastoService.atualizar(gasto.id, payload).subscribe({
            next: () => {
                this.cancelarEdicaoLinha();
                this.pesquisar();
            },
            error: error => {
                console.error('Erro ao alterar gasto na linha:', error);
                this.erro.set('Não foi possível salvar as alterações desse gasto.');
                this.salvandoLinha.set(false);
            }
        });
    }

    cancelarEdicaoLinha(): void {
        this.linhaEditandoId.set(null);
        this.salvandoLinha.set(false);
    }

    private carregarCategorias(): void {
        this.categoriaService.listar().subscribe({
            next: categorias => this.categorias.set(categorias),
            error: error => {
                console.error('Erro ao carregar categorias:', error);
                this.erro.set('Não foi possível carregar as categorias.');
            }
        });
    }

    private dataParaInput(data?: string): string {
        if (!data) {
            return '';
        }
        if (data.includes('/')) {
            const [dia, mes, ano] = data.slice(0, 10).split('/');
            return `${ano}-${mes}-${dia}`;
        }
        return data.slice(0, 10);
    }

    private formatarDataParaBackend(data: string): string {
        const [ano, mes, dia] = data.split('-');
        return `${dia}/${mes}/${ano}`;
    }

    private converterDataParaPeriodo(data: string): number {
        const [ano, mes] = data.split('-');
        return Number(`${ano}${mes}`);
    }
}
