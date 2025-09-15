import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useRef } from "react";
import type { Branch } from "@shared/schema";

export default function BranchesTab() {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);

  const { data: branches = [], isLoading } = useQuery<Branch[]>({
    queryKey: ["/api/branches"],
  });

  useEffect(() => {
    if (branches.length > 0 && chartRef.current && window.Chart) {
      // Destroy existing chart
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }

      const ctx = chartRef.current.getContext('2d');
      chartInstance.current = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels: branches.map(branch => branch.name.replace("Chi nhánh ", "")),
          datasets: [{
            label: 'Doanh thu (triệu đồng)',
            data: branches.map(branch => parseFloat(branch.monthlyRevenue || "0") / 1000),
            backgroundColor: '#43B0A5'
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
  }, [branches]);

  if (isLoading) {
    return (
      <div className="row">
        <div className="col-12 col-lg-6">
          <Card>
            <CardHeader>
              <h5 className="mb-0">KPI theo chi nhánh</h5>
            </CardHeader>
            <CardContent>
              <Skeleton className="w-full h-64" />
            </CardContent>
          </Card>
        </div>
        <div className="col-12 col-lg-6">
          <Card>
            <CardHeader>
              <h5 className="mb-0">Danh sách chi nhánh</h5>
            </CardHeader>
            <CardContent>
              <Skeleton className="w-full h-64" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="row">
      <div className="col-12 col-lg-6">
        <Card>
          <CardHeader>
            <h5 className="mb-0">KPI theo chi nhánh</h5>
          </CardHeader>
          <CardContent>
            <div className="chart-container" style={{ position: "relative", height: "300px" }}>
              <canvas ref={chartRef} data-testid="branch-kpi-chart"></canvas>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <div className="col-12 col-lg-6">
        <Card>
          <CardHeader>
            <h5 className="mb-0">Danh sách chi nhánh</h5>
          </CardHeader>
          <CardContent>
            <div className="row">
              {branches.map((branch) => (
                <div key={branch.id} className="col-12 mb-3" data-testid={`branch-${branch.id}`}>
                  <div className="d-flex justify-content-between align-items-center p-3 border rounded">
                    <div>
                      <h6 className="mb-1" data-testid={`branch-name-${branch.id}`}>{branch.name}</h6>
                      <small className="text-muted" data-testid={`branch-address-${branch.id}`}>{branch.address}</small>
                    </div>
                    <div className="text-end">
                      <div className="fw-bold text-success" data-testid={`branch-revenue-${branch.id}`}>
                        {parseFloat(branch.monthlyRevenue || "0").toLocaleString('vi-VN')}₫
                      </div>
                      <small className="text-muted">Doanh thu tháng</small>
                    </div>
                  </div>
                </div>
              ))}
              
              {branches.length === 0 && (
                <div className="col-12">
                  <div className="text-center py-4 text-muted" data-testid="empty-branches">
                    Chưa có chi nhánh nào
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
