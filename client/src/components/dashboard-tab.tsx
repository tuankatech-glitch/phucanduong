import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useRef } from "react";

// Chart.js types
declare global {
  interface Window {
    Chart: any;
  }
}

export default function DashboardTab() {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);

  const { data: metrics, isLoading: metricsLoading } = useQuery<{totalRevenue: string, activeCards: number, branches: number, staff: number}>({
    queryKey: ["/api/dashboard/metrics"],
  });

  const { data: revenueData, isLoading: revenueLoading } = useQuery<{labels: string[], data: number[]}>({
    queryKey: ["/api/dashboard/revenue-chart"],
  });

  useEffect(() => {
    if (revenueData && chartRef.current && window.Chart) {
      // Destroy existing chart
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }

      const ctx = chartRef.current.getContext('2d');
      chartInstance.current = new window.Chart(ctx, {
        type: 'line',
        data: {
          labels: revenueData?.labels || [],
          datasets: [{
            label: 'Doanh thu (triệu đồng)',
            data: revenueData?.data || [],
            borderColor: '#43B0A5',
            backgroundColor: 'rgba(67, 176, 165, 0.1)',
            tension: 0.4,
            fill: true
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });
    }

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [revenueData]);

  // Load Chart.js dynamically
  useEffect(() => {
    if (!window.Chart) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  if (metricsLoading) {
    return (
      <div className="row">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="col-12 col-md-6 col-lg-3">
            <Card className="metric-card">
              <CardContent className="p-4">
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-4 w-16" />
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Metrics Cards */}
      <div className="row">
        <div className="col-12 col-md-6 col-lg-3">
          <div className="metric-card">
            <div className="metric-value" data-testid="metric-revenue">{metrics?.totalRevenue || "0"}₫</div>
            <div className="metric-label">Doanh thu tháng</div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-lg-3">
          <div className="metric-card">
            <div className="metric-value" data-testid="metric-cards">{metrics?.activeCards || 0}</div>
            <div className="metric-label">Thẻ đang hoạt động</div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-lg-3">
          <div className="metric-card">
            <div className="metric-value" data-testid="metric-branches">{metrics?.branches || 0}</div>
            <div className="metric-label">Chi nhánh</div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-lg-3">
          <div className="metric-card">
            <div className="metric-value" data-testid="metric-staff">{metrics?.staff || 0}</div>
            <div className="metric-label">Nhân viên</div>
          </div>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-12 col-lg-8">
          <Card>
            <CardHeader>
              <h5 className="mb-0">Biểu đồ doanh thu 6 tháng</h5>
            </CardHeader>
            <CardContent>
              <div className="chart-container" style={{ position: "relative", height: "300px" }}>
                {revenueLoading ? (
                  <Skeleton className="w-full h-full" />
                ) : (
                  <canvas ref={chartRef} data-testid="revenue-chart"></canvas>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="col-12 col-lg-4">
          <Card>
            <CardHeader>
              <h5 className="mb-0">Hoạt động gần đây</h5>
            </CardHeader>
            <CardContent>
              <div className="d-flex align-items-center mb-3" data-testid="activity-card-activation">
                <div className="bg-success rounded-circle p-2 me-3">
                  <i className="bi bi-credit-card text-white"></i>
                </div>
                <div>
                  <div className="fw-semibold">Thẻ mới được kích hoạt</div>
                  <small className="text-muted">2 phút trước</small>
                </div>
              </div>
              <div className="d-flex align-items-center mb-3" data-testid="activity-transaction">
                <div className="bg-info rounded-circle p-2 me-3">
                  <i className="bi bi-cash-stack text-white"></i>
                </div>
                <div>
                  <div className="fw-semibold">Giao dịch 150,000₫</div>
                  <small className="text-muted">5 phút trước</small>
                </div>
              </div>
              <div className="d-flex align-items-center" data-testid="activity-new-staff">
                <div className="bg-warning rounded-circle p-2 me-3">
                  <i className="bi bi-person-plus text-white"></i>
                </div>
                <div>
                  <div className="fw-semibold">Nhân viên mới</div>
                  <small className="text-muted">1 giờ trước</small>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
