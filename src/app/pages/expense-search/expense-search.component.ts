    import { Component, OnInit, computed, inject, signal } from '@angular/core';
    import { CurrencyPipe, DatePipe } from '@angular/common';
    import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
    import { Categoria, Gasto, ResumoGastos } from '../../core/models/gasto.models';
    import { GastoService } from '../../core/services/gasto.service';
    import { CategoriaService } from '../../core/services/categoria.service';
    
    @Component({
        selector: 'app-expense-search',
        standalone: true,
        imports: [ReactiveFormsModule, CurrencyPipe, DatePipe],
        template: `
        <section class="container page-head">
          <div>
            <span class="eyebrow">Consulta</span>
            <h1>Ver gastos</h1>
            <p>Pesquise seus gastos por mês e filtre os resultados encontrados.</p>
          </div>
        </section>
    
        <section class="container search-grid">
          <form class="card filter-card" [formGroup]="form" (ngSubmit)="pesquisar()">
            <div class="filter-heading">
              <span class="filter-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M7 2h2v2h6V2h2v2h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3V2Zm13 8H4v10h16V10ZM4 8h16V6H4v2Z"/>
                </svg>
              </span>

              <div>
                <h2>Pesquisar período</h2>
                <small>Encontre seus gastos rapidamente</small>
              </div>
            </div>
    
            @if (erro()) {
              <div class="error">{{ erro() }}</div>
            }
    
            <div class="field month-field">
              <label>Mês</label>
              <input formControlName="mes" type="month">
    
              @if (form.controls.mes.touched && form.controls.mes.hasError('required')) {
                <small class="field-error">Informe o mês da pesquisa.</small>
              }
            </div>
    
            <div class="field term-field">
              <label>Filtro</label>
              <input
                formControlName="termo"
                placeholder="Descrição, categoria ou situação..."
              >
            </div>
    
            <button
              type="submit"
              class="btn btn-primary"
              [disabled]="loading()"
            >
              {{ loading() ? 'Pesquisando...' : 'Pesquisar' }}
            </button>
          </form>
    
          <section class="results-area">
              @if (todosPagos()) {
                  <section class="paid-alert">
                      <div class="paid-alert-icon">✓</div>
    
                      <div>
                          <strong>Todos os gastos do {{ periodoFormatado() }} foram pagos.</strong>
                          <span>Não existem despesas pendentes nos resultados filtrados.</span>
                      </div>
                  </section>
              }    
            <section class="summary-grid">
              <article class="card kpi" [class.kpi-success]="todosPagos()">
                <span>Total filtrado</span>
                <strong>{{ totalFiltrado() | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</strong>
                <small>Soma dos gastos exibidos</small>
              </article>
    
              <article class="card kpi" [class.kpi-success]="todosPagos()">
                <span>Pago</span>
                <strong>{{ totalPago() | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</strong>
                <small>Despesas pagas</small>
              </article>
    
              <article class="card kpi" [class.kpi-success]="todosPagos()">
                <span>Pendente</span>
                <strong>{{ totalPendente() | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}</strong>
                <small>Despesas em aberto</small>
              </article>
    
              <article class="card kpi" [class.kpi-success]="todosPagos()">
                  <span>Registros</span>
                  <strong>{{ gastosFiltrados().length }}</strong>
                  <small>Gastos encontrados</small>
              </article>
            </section>
    
            <article class="card table-card">
              <div class="toolbar">
                <div>
                  <h2>Gastos do período</h2>
                  <small>{{ periodoFormatado() }}</small>
                </div>
              </div>
    
              @if (loading()) {
                <div class="empty">Carregando gastos...</div>
              } @else if (pesquisou() && gastosFiltrados().length === 0) {
                <div class="empty">Nenhum gasto encontrado para esse período.</div>
              } @else if (!pesquisou()) {
                <div class="empty">Selecione um mês e clique em pesquisar.</div>
              } @else {
                <div class="table">
                  <div class="row header">
                    <span>Descrição</span>
                    <span>Categoria</span>
                    <span>Vencimento</span>
                    <span>Situação</span>
                    <span>Valor</span>
                    <span>Ações</span>
                  </div>

                    @for (gasto of gastosFiltrados(); track $index) {
                        @if (linhaEditandoId() === gasto.id) {
                            <form
                                    class="row row-edit"
                                    [formGroup]="linhaForm"
                                    (ngSubmit)="salvarLinha(gasto)"
                            >
                                <input
                                        class="inline-control"
                                        formControlName="descricao"
                                        aria-label="Descrição"
                                        placeholder="Descrição"
                                >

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

                                <input
                                        class="inline-control"
                                        formControlName="dataVencimento"
                                        type="date"
                                        aria-label="Data de vencimento"
                                >

                                <select class="inline-control" formControlName="situacao" aria-label="Situação">
                                    <option value="PENDENTE">Pendente</option>
                                    <option value="PAGO">Pago</option>
                                    <option value="CANCELADO">Cancelado</option>
                                </select>

                                <input
                                        class="inline-control inline-money"
                                        formControlName="valor"
                                        type="number"
                                        inputmode="decimal"
                                        min="0.01"
                                        step="0.01"
                                        aria-label="Valor"
                                >

                                <span class="row-actions">
                                    <button
                                            type="submit"
                                            class="icon-btn icon-btn-save"
                                            [disabled]="salvandoLinha()"
                                            title="Salvar alterações"
                                            aria-label="Salvar alterações"
                                    >
                                        @if (salvandoLinha()) {
                                            <span class="spinner spinner-blue"></span>
                                        } @else {
                                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                                <path d="M9.2 16.6 4.9 12.3 3.5 13.7 9.2 19.4 21 7.6 19.6 6.2 9.2 16.6Z"/>
                                            </svg>
                                        }
                                        <span class="tooltip">Salvar</span>
                                    </button>

                                    <button
                                            type="button"
                                            class="icon-btn icon-btn-cancel"
                                            [disabled]="salvandoLinha()"
                                            title="Cancelar edição"
                                            aria-label="Cancelar edição"
                                            (click)="cancelarEdicaoLinha()"
                                    >
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5Z"/>
                                        </svg>
                                        <span class="tooltip">Cancelar</span>
                                    </button>
                                </span>
                            </form>
                        } @else {
                        <div
                                class="row"
                                [class.row-paid-flash]="foiPagoRecentemente(gasto)"
                        >
    <span>
      <strong>{{ gasto.descricao }}</strong>
      <small>Período {{ formatarPeriodo(gasto.periodo) }}</small>
    </span>

                            <span>{{ gasto.nomeCategoria || 'Sem categoria' }}</span>

                            <span>{{ formatarData(gasto.dataVencimento) }}</span>

                            <span>
      <b
              class="badge"
              [class.badge-ok]="gasto.situacao === 'PAGO'"
              [class.badge-warn]="gasto.situacao === 'PENDENTE'"
              [class.badge-danger]="gasto.situacao === 'CANCELADO'"
      >
        {{ gasto.situacao }}
      </b>
    </span>

                            <span class="money">
      {{ gasto.valor | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}
    </span>

                            <span class="row-actions">
      <button
              type="button"
              class="icon-btn icon-btn-edit"
              title="Alterar"
              aria-label="Alterar"
              (click)="editarLinha(gasto)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20h4l10.8-10.8a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L4 16v4Zm2-3.2 9.8-9.8 1.2 1.2L7.2 18H6v-1.2ZM14.8 6 16 4.8 17.2 6 16 7.2 14.8 6Z"/>
        </svg>

        <span class="tooltip">Alterar</span>
      </button>

      <button
              type="button"
              class="icon-btn icon-btn-delete"
              title="Excluir"
              aria-label="Excluir"
              (click)="excluir(gasto)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-2 6h10l-.7 10.2A2 2 0 0 1 14.3 21H9.7a2 2 0 0 1-2-1.8L7 9Zm3 2v7h2v-7h-2Zm4 0v7h2v-7h-2Z"/>
        </svg>

        <span class="tooltip">Excluir</span>
      </button>

                                @if (gasto.situacao !== 'PAGO') {
                                    <button
                                            type="button"
                                            class="icon-btn icon-btn-pay"
                                            [class.icon-btn-loading]="estaPagando(gasto)"
                                            [disabled]="estaPagando(gasto)"
                                            title="Marcar como pago"
                                            aria-label="Marcar como pago"
                                            (click)="pagar(gasto)"
                                    >
          @if (estaPagando(gasto)) {
              <span class="spinner"></span>
          } @else {
              <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9.2 16.6 4.9 12.3 3.5 13.7 9.2 19.4 21 7.6 19.6 6.2 9.2 16.6Z"/>
            </svg>
          }

                                        <span class="tooltip">Pagar</span>
        </button>
                                }
    </span>
                        </div>
                        }
                    }
                </div>
              }
            </article>
          </section>
        </section>
      `,
        styles: [`
          .paid-alert {
            display: flex;
            align-items: center;
            gap: 14px;
            padding: 18px 20px;
            border-radius: 24px;
            background: linear-gradient(135deg, #dcfce7, #f0fdf4);
            border: 1px solid #bbf7d0;
            box-shadow: 0 18px 40px rgba(22, 163, 74, .12);
            color: #14532d;
          }
    
          .paid-alert-icon {
            width: 46px;
            height: 46px;
            border-radius: 16px;
            background: linear-gradient(135deg, #16a34a, #22c55e);
            color: white;
            display: grid;
            place-items: center;
            font-size: 24px;
            font-weight: 900;
            flex: 0 0 auto;
          }
    
          .paid-alert strong {
            display: block;
            font-size: 17px;
            margin-bottom: 4px;
          }
    
          .paid-alert span {
            display: block;
            color: #166534;
            font-weight: 600;
          }
    
          .kpi-success {
            background: linear-gradient(135deg, #f0fdf4, #ffffff);
            border: 1px solid #bbf7d0;
            box-shadow: 0 18px 45px rgba(22, 163, 74, .12);
          }
    
          .kpi-success span {
            color: #15803d;
          }
    
          .kpi-success strong {
            color: #14532d;
          }
    
          .kpi-success small {
            color: #166534;
          }
        .page-head {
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
    
        .search-grid {
          display: grid;
          gap: 18px;
        }
    
        .filter-card {
          padding: 16px 18px;
          display: grid;
          grid-template-columns: minmax(210px, auto) 200px minmax(260px, 1fr) 140px;
          align-items: end;
          gap: 14px;
        }
    
        .filter-heading {
          display: flex;
          align-items: center;
          align-self: center;
          gap: 11px;
          min-width: 0;
        }

        .filter-icon {
          width: 42px;
          height: 42px;
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          border-radius: 14px;
          color: white;
          background: linear-gradient(135deg, #2563eb, #7c3aed);
          box-shadow: 0 10px 22px rgba(37, 99, 235, .22);
        }

        .filter-icon svg {
          width: 20px;
          height: 20px;
          fill: currentColor;
        }

        .filter-heading h2 {
          margin: 0;
          font-size: 17px;
          line-height: 1.2;
        }

        .filter-heading small {
          display: block;
          margin-top: 3px;
          color: var(--muted);
          font-size: 12px;
          white-space: nowrap;
        }

        .filter-card .field {
          gap: 5px;
        }

        .filter-card .field input {
          min-height: 44px;
          padding: 10px 12px;
          border-radius: 14px;
        }
    
        .filter-card button {
          justify-content: center;
          min-height: 44px;
          border-radius: 14px;
        }

        .filter-card > .error {
          grid-column: 1 / -1;
          padding: 9px 12px;
        }
    
        .results-area {
          display: grid;
          gap: 18px;
        }
    
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;
        }
    
        .kpi {
          padding: 22px;
        }
    
        .kpi span {
          font-size: 13px;
          color: var(--muted);
          font-weight: 800;
          text-transform: uppercase;
        }
    
        .kpi strong {
          display: block;
          font-size: 26px;
          margin: 12px 0;
        }
    
        .kpi small {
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
    
        .table {
          width: 100%;
          display: block;
          overflow-x: auto;
        }

          .row {
            display: grid;
            grid-template-columns: minmax(200px, 1.4fr) 150px 120px 120px 120px 150px;
            gap: 14px;
            align-items: center;
            padding: 14px 0;
            border-bottom: 1px solid var(--border);
            min-width: 900px;
          }
          .row-paid-flash {
            background: linear-gradient(90deg, rgba(220, 252, 231, .9), rgba(255, 255, 255, 0));
            box-shadow: inset 4px 0 0 #22c55e;
          }

          .row-edit {
            margin: 6px -10px;
            padding: 12px 10px;
            border: 1px solid #c7d2fe;
            border-radius: 16px;
            background: linear-gradient(135deg, #f8faff, #ffffff);
            box-shadow: 0 12px 28px rgba(79, 70, 229, .08);
          }

          .inline-control {
            width: 100%;
            min-width: 0;
            min-height: 38px;
            padding: 8px 9px;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            background: #fff;
            color: var(--text);
            font: inherit;
            outline: none;
          }

          .inline-control:focus {
            border-color: #6366f1;
            box-shadow: 0 0 0 3px rgba(99, 102, 241, .12);
          }

          .inline-money {
            text-align: right;
            font-weight: 800;
          }

          .row-actions {
            display: flex;
            align-items: center;
            gap: 8px;
          }

          .icon-btn {
            position: relative;
            width: 36px;
            height: 36px;
            border: 0;
            border-radius: 13px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: transform .16s ease, box-shadow .16s ease, background .16s ease, opacity .16s ease;
            box-shadow: 0 8px 18px rgba(15, 23, 42, .08);
          }

          .icon-btn:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 12px 24px rgba(15, 23, 42, .14);
          }

          .icon-btn:active:not(:disabled) {
            transform: translateY(0) scale(.96);
          }

          .icon-btn:disabled {
            opacity: .75;
            cursor: not-allowed;
          }

          .icon-btn svg {
            width: 18px;
            height: 18px;
            fill: currentColor;
          }

          .icon-btn-edit {
            background: #eef2ff;
            color: #4338ca;
          }

          .icon-btn-edit:hover:not(:disabled) {
            background: #e0e7ff;
          }

          .icon-btn-delete {
            background: #fee2e2;
            color: #b91c1c;
          }

          .icon-btn-delete:hover:not(:disabled) {
            background: #fecaca;
          }

          .icon-btn-pay {
            background: #dcfce7;
            color: #15803d;
          }

          .icon-btn-save {
            background: #dbeafe;
            color: #1d4ed8;
          }

          .icon-btn-cancel {
            background: #f1f5f9;
            color: #475569;
          }

          .spinner-blue {
            border-color: rgba(37, 99, 235, .2);
            border-top-color: #2563eb;
          }

          .icon-btn-pay:hover:not(:disabled) {
            background: #bbf7d0;
          }

          .icon-btn-loading {
            background: #f0fdf4;
            color: #16a34a;
          }

          .tooltip {
            position: absolute;
            bottom: calc(100% + 8px);
            left: 50%;
            transform: translateX(-50%) translateY(4px);
            background: #0f172a;
            color: white;
            font-size: 12px;
            font-weight: 800;
            padding: 6px 8px;
            border-radius: 8px;
            opacity: 0;
            pointer-events: none;
            white-space: nowrap;
            transition: opacity .16s ease, transform .16s ease;
            z-index: 5;
          }

          .tooltip::after {
            content: "";
            position: absolute;
            top: 100%;
            left: 50%;
            transform: translateX(-50%);
            border-width: 5px;
            border-style: solid;
            border-color: #0f172a transparent transparent transparent;
          }

          .icon-btn:hover .tooltip {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }

          .spinner {
            width: 16px;
            height: 16px;
            border: 2px solid rgba(22, 163, 74, .22);
            border-top-color: #16a34a;
            border-radius: 50%;
            animation: spin .75s linear infinite;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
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
    
        .money {
          font-weight: 900;
          white-space: nowrap;
        }
    
        .badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 6px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 900;
          white-space: nowrap;
        }
    
        .badge-ok {
          background: #dcfce7;
          color: #166534;
        }
    
        .badge-warn {
          background: #fef3c7;
          color: #92400e;
        }
    
        .badge-danger {
          background: #fee2e2;
          color: #991b1b;
        }
    
        .field-error {
          display: block;
          margin-top: 6px;
          color: #dc2626;
          font-size: 12px;
          font-weight: 700;
        }
    
        @media (max-width: 1050px) {
          .filter-card {
            grid-template-columns: 190px minmax(220px, 1fr) 130px;
          }

          .filter-heading {
            grid-column: 1 / -1;
          }
    
          .summary-grid {
            grid-template-columns: 1fr 1fr;
          }
        }
    
        @media (max-width: 640px) {
          .filter-card {
            grid-template-columns: 1fr;
            padding: 16px;
          }

          .filter-heading {
            grid-column: auto;
          }

          .filter-heading small {
            white-space: normal;
          }

          .filter-card button {
            width: 100%;
          }

          .summary-grid {
            grid-template-columns: 1fr;
          }
    
          .row {
            grid-template-columns: 1fr;
            gap: 8px;
            min-width: 0;
          }
    
          .row.header {
            display: none;
          }
    
          h1 {
            font-size: 34px;
          }
        }
      `]
    })
    export class ExpenseSearchComponent implements OnInit {
        private readonly fb = inject(FormBuilder);
        private readonly gastoService = inject(GastoService);
        private readonly categoriaService = inject(CategoriaService);
    
        loading = signal(false);
        erro = signal('');
        pesquisou = signal(false);
        gastos = signal<Gasto[]>([]);
        categorias = signal<Categoria[]>([]);
        periodoPesquisado = signal<number | null>(null);
        linhaEditandoId = signal<number | null>(null);
        salvandoLinha = signal(false);
    
        form = this.fb.nonNullable.group({
            mes: [this.getMesAtualInput(), Validators.required],
            termo: ['']
        });

        linhaForm = this.fb.nonNullable.group({
            descricao: ['', Validators.required],
            valor: [0, [Validators.required, Validators.min(0.01)]],
            dataVencimento: ['', Validators.required],
            situacao: ['PENDENTE', Validators.required],
            idCategoria: [0]
        });
    
        gastosFiltrados = computed(() => {
            const termo = this.form.controls.termo.value.toLowerCase().trim();
    
            if (!termo) {
                return this.gastos();
            }
    
            return this.gastos().filter(gasto =>
                `${gasto.descricao ?? ''} ${gasto.nomeCategoria ?? ''} ${gasto.situacao ?? ''}`
                    .toLowerCase()
                    .includes(termo)
            );
        });
    
        idsPagando = signal<number[]>([]);
        idsPagosRecentemente = signal<number[]>([]);
    
        todosPagos = computed(() =>
            this.gastosFiltrados().length > 0 && this.totalPendente() === 0
        );
    
        totalFiltrado = computed(() =>
            this.gastosFiltrados()
                .reduce((acc, gasto) => acc + Number(gasto.valor || 0), 0)
        );
    
        totalPago = computed(() =>
            this.gastosFiltrados()
                .filter(gasto => gasto.situacao === 'PAGO')
                .reduce((acc, gasto) => acc + Number(gasto.valor || 0), 0)
        );
    
        totalPendente = computed(() =>
            this.gastosFiltrados()
                .filter(gasto => gasto.situacao === 'PENDENTE')
                .reduce((acc, gasto) => acc + Number(gasto.valor || 0), 0)
        );
    
        periodoFormatado = computed(() => {
            const periodo = this.periodoPesquisado();
    
            return periodo ? `Período ${this.formatarPeriodo(periodo)}` : 'Nenhum período pesquisado';
        });
    
        ngOnInit(): void {
            this.carregarCategorias();
            this.pesquisar();
        }
    
        pesquisar(): void {
            if (this.form.invalid) {
                this.form.markAllAsTouched();
                return;
            }
    
            this.loading.set(true);
            this.erro.set('');
            this.pesquisou.set(true);
    
            const periodo = this.converterMesParaPeriodo(this.form.controls.mes.value);
            this.periodoPesquisado.set(periodo);
    
            this.gastoService.resumoPorPeriodo(periodo).subscribe({
                next: resumo => {
                    const gastos = this.extrairGastosResumo(resumo);
                    this.gastos.set(gastos);
                },
                error: error => {
                    console.error('Erro ao pesquisar gastos:', error);
                    this.gastos.set([]);
                    this.erro.set('Não foi possível pesquisar os gastos desse período.');
                },
                complete: () => this.loading.set(false)
            });
        }
    
        private extrairGastosResumo(resumo: ResumoGastos): Gasto[] {
            const resumoAny = resumo as any;
    
            return resumoAny.gastosDTO
                ?? resumoAny.gastos
                ?? resumoAny.listaGastos
                ?? [];
        }
    
        formatarData(data?: string): string {
            if (!data) {
                return '-';
            }
    
            // Se já veio no formato dd/MM/yyyy, retorna como está
            if (data.includes('/')) {
                return data;
            }
    
            // Se veio no formato yyyy-MM-dd, converte para dd/MM/yyyy
            const [ano, mes, dia] = data.slice(0, 10).split('-');
    
            return `${dia}/${mes}/${ano}`;
        }
    
        private getMesAtualInput(): string {
            const hoje = new Date();
            const ano = hoje.getFullYear();
            const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    
            return `${ano}-${mes}`;
        }
    
        private converterMesParaPeriodo(mesInput: string): number {
            const [ano, mes] = mesInput.split('-');
    
            return Number(`${ano}${mes}`);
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
    
        excluir(gasto: Gasto): void {
            if (!gasto.id || !confirm(`Excluir o gasto "${gasto.descricao}"?`)) {
                return;
            }
    
            const listaAnterior = [...this.gastos()];
    
            this.gastos.set(this.gastos().filter(item => item.id !== gasto.id));
    
            this.gastoService.excluir(gasto.id).subscribe({
                error: error => {
                    console.error('Erro ao excluir gasto:', error);
                    this.gastos.set(listaAnterior);
                    this.erro.set('Não foi possível excluir o gasto.');
                }
            });
        }
    
        pagar(gasto: Gasto): void {
            if (!gasto.id || gasto.situacao === 'PAGO' || this.estaPagando(gasto)) {
                return;
            }
    
            const listaAnterior = [...this.gastos()];
            const id = gasto.id;
    
            this.idsPagando.set([...this.idsPagando(), id]);
            this.erro.set('');
    
            this.gastos.set(
                this.gastos().map(item =>
                    item.id === id
                        ? {
                            ...item,
                            situacao: 'PAGO',
                            dataPagamento: new Date().toISOString()
                        }
                        : item
                )
            );
    
            this.gastoService.pagarGasto(id).subscribe({
                next: gastoAtualizado => {
                    this.gastos.set(
                        this.gastos().map(item =>
                            item.id === id
                                ? {
                                    ...item,
                                    ...gastoAtualizado,
                                    situacao: gastoAtualizado?.situacao ?? 'PAGO'
                                }
                                : item
                        )
                    );
    
                    this.marcarComoPagoRecentemente(id);
                },
                error: error => {
                    console.error('Erro ao pagar gasto:', error);
                    this.gastos.set(listaAnterior);
                    this.erro.set('Não foi possível marcar o gasto como pago.');
                },
                complete: () => {
                    this.idsPagando.set(this.idsPagando().filter(itemId => itemId !== id));
                }
            });
        }
    
        estaPagando(gasto: Gasto): boolean {
            return !!gasto.id && this.idsPagando().includes(gasto.id);
        }
    
        foiPagoRecentemente(gasto: Gasto): boolean {
            return !!gasto.id && this.idsPagosRecentemente().includes(gasto.id);
        }
    
        private marcarComoPagoRecentemente(id: number): void {
            this.idsPagosRecentemente.set([...this.idsPagosRecentemente(), id]);
    
            setTimeout(() => {
                this.idsPagosRecentemente.set(
                    this.idsPagosRecentemente().filter(itemId => itemId !== id)
                );
            }, 1800);
        }
    
        formatarPeriodo(periodo?: number): string {
            if (!periodo) {
                return '-';
            }
    
            const periodoTexto = String(periodo).padStart(6, '0');
            const ano = periodoTexto.slice(0, 4);
            const mes = periodoTexto.slice(4, 6);
    
            return `${mes}/${ano}`;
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
