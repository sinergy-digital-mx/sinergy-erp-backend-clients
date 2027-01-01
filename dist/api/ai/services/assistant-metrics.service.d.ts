import { DataSource } from 'typeorm';
import { AssistantChart } from '../utils/assistant-chart.util';
export declare const CHART_GROUPS: readonly ["day", "week", "month", "branch", "status", "seller", "customer", "product"];
export interface MetricsResult {
    content: Record<string, unknown>;
    action?: AssistantChart;
}
export declare class AssistantMetricsService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    salesChart(tenantId: string, input: Record<string, unknown>): Promise<MetricsResult>;
    private groupedRows;
    customerMetrics(tenantId: string, input: Record<string, unknown>): Promise<MetricsResult>;
    inactiveCustomers(tenantId: string, input: Record<string, unknown>): Promise<MetricsResult>;
}
