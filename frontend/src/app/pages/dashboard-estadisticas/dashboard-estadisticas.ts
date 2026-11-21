import { Component, inject, signal, OnInit, OnDestroy, ElementRef, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import { EstadisticasService } from '../../services/estadisticas';

// Registramos todos los controladores y elementos visuales de Chart.js
Chart.register(...registerables);

@Component({
    selector: 'app-dashboard-estadisticas',
    imports: [FormsModule],
    templateUrl: './dashboard-estadisticas.html',
    styleUrl: './dashboard-estadisticas.css',
})
export class DashboardEstadisticas implements OnInit, OnDestroy {
    private readonly estadisticasService = inject(EstadisticasService);

    // Referencias a los 3 elementos Canvas del HTML
    readonly canvasPublicaciones = viewChild<ElementRef<HTMLCanvasElement>>('canvasPublicaciones');
    readonly canvasComentarios = viewChild<ElementRef<HTMLCanvasElement>>('canvasComentarios');
    readonly canvasPosts = viewChild<ElementRef<HTMLCanvasElement>>('canvasPosts');

    // Estados de carga
    readonly cargando = signal<boolean>(true);

    // Filtros de fecha elegibles por el usuario (por defecto: últimos 30 días)
    fechaDesde = '';
    fechaHasta = '';

    // Instancias de Chart.js para destruirlas al actualizar y evitar fugas de memoria
    private chartPublicaciones: Chart | null = null;
    private chartComentarios: Chart | null = null;
    private chartPosts: Chart | null = null;

    ngOnInit(): void {
        // Calculamos rango por defecto: desde hace 30 días hasta hoy
        const hoy = new Date();
        const hace30Dias = new Date();
        hace30Dias.setDate(hoy.getDate() - 30);

        this.fechaHasta = hoy.toISOString().split('T')[0];
        this.fechaDesde = hace30Dias.toISOString().split('T')[0];

        this.cargarDatos();
    }

    ngOnDestroy(): void {
        this.destruirGraficos();
    }

    // Carga en paralelo los 3 endpoints con forkJoin
    cargarDatos(): void {
        this.cargando.set(true);

        forkJoin({
            publicaciones: this.estadisticasService.obtenerPublicacionesPorUsuario(this.fechaDesde, this.fechaHasta),
            comentarios: this.estadisticasService.obtenerComentariosTotales(this.fechaDesde, this.fechaHasta),
            comentariosPosts: this.estadisticasService.obtenerComentariosPorPublicacion(this.fechaDesde, this.fechaHasta),
        }).subscribe({
            next: (res) => {
                this.cargando.set(false);
                // Esperamos al siguiente tick para que los canvas existan en el DOM
                setTimeout(() => {
                    this.renderizarGraficos(res.publicaciones, res.comentarios, res.comentariosPosts);
                }, 50);
            },
            error: () => {
                this.cargando.set(false);
            },
        });
    }

    aplicarFiltro(): void {
        this.destruirGraficos();
        this.cargarDatos();
    }

    private destruirGraficos(): void {
        if (this.chartPublicaciones) { this.chartPublicaciones.destroy(); this.chartPublicaciones = null; }
        if (this.chartComentarios) { this.chartComentarios.destroy(); this.chartComentarios = null; }
        if (this.chartPosts) { this.chartPosts.destroy(); this.chartPosts = null; }
    }

    private renderizarGraficos(publicaciones: any[], comentarios: any[], posts: any[]): void {
        this.destruirGraficos();

        // 1. GRÁFICO DE BARRAS: Publicaciones por Usuario
        const ctxPub = this.canvasPublicaciones()?.nativeElement.getContext('2d');
        if (ctxPub) {
            this.chartPublicaciones = new Chart(ctxPub, {
                type: 'bar',
                data: {
                    labels: publicaciones.length ? publicaciones.map((p) => `@${p.nombreUsuario}`) : ['Sin datos'],
                    datasets: [{
                        label: 'Publicaciones creadas',
                        data: publicaciones.length ? publicaciones.map((p) => p.total) : [0],
                        backgroundColor: 'rgba(59, 130, 246, 0.7)',
                        borderColor: '#3b82f6',
                        borderWidth: 1,
                        borderRadius: 6,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: '#334155' } },
                        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
                    },
                },
            });
        }

        // 2. GRÁFICO DE LÍNEAS: Evolución de Comentarios en el Tiempo
        const ctxCom = this.canvasComentarios()?.nativeElement.getContext('2d');
        if (ctxCom) {
            this.chartComentarios = new Chart(ctxCom, {
                type: 'line',
                data: {
                    labels: comentarios.length ? comentarios.map((c) => c.fecha) : ['Sin datos'],
                    datasets: [{
                        label: 'Comentarios realizados',
                        data: comentarios.length ? comentarios.map((c) => c.total) : [0],
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.3,
                        pointBackgroundColor: '#10b981',
                        pointRadius: 4,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: '#334155' } },
                        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
                    },
                },
            });
        }

        // 3. GRÁFICO DE TORTA / DONA: Comentarios por Publicación
        const ctxPosts = this.canvasPosts()?.nativeElement.getContext('2d');
        if (ctxPosts) {
            this.chartPosts = new Chart(ctxPosts, {
                type: 'doughnut',
                data: {
                    labels: posts.length
                        ? posts.map((p) => (p.titulo.length > 20 ? p.titulo.slice(0, 20) + '...' : p.titulo))
                        : ['Sin datos'],
                    datasets: [{
                        data: posts.length ? posts.map((p) => p.total) : [1],
                        backgroundColor: [
                            '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
                            '#10b981', '#06b6d4', '#6366f1', '#f97316',
                        ],
                        borderColor: '#1e293b',
                        borderWidth: 2,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: '#cbd5e1', font: { size: 11 }, padding: 12 },
                        },
                    },
                },
            });
        }
    }
}