import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useRef } from "react";
import type { Transaction } from "@shared/schema";

export default function CashflowTab() {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);

  const { data: transactions = [], isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  useEffect(() => {
    if (transactions.length > 0 && chartRef.current && window.Chart) {
      // Destroy existing chart
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }

      // Calculate totals
      const totalIncome = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
      
      const totalExpense = transactions
        .filter(t => t.type === "expense") 
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
      
      const profit = totalIncome - totalExpense;

      const ctx = chartRef.current.getContext('2d');
      chartInstance.current = new window.Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Thu nhập', 'Chi phí', 'Lợi nhuận'],
          datasets: [{
            data: [totalIncome, totalExpense, Math.max(0, profit)],
            backgroundColor: ['#43B0A5', '#ffc107', '#28a745']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [transactions]);

  if (isLoading) {
    return (
      <div className="row">
        <div className="col-12 col-lg-8">
          <Card>
            <CardHeader>
              <h5 className="mb-0">Biểu đồ dòng tiền</h5>
            </CardHeader>
            <CardContent>
              <Skeleton className="w-full h-64" />
            </CardContent>
          </Card>
        </div>
        <div className="col-12 col-lg-4">
          <Card>
            <CardHeader>
              <h5 className="mb-0">Giao dịch gần đây</h5>
            </CardHeader>
            <CardContent>
              <Skeleton className="w-full h-64" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const formatAmount = (amount: string) => {
    return parseFloat(amount).toLocaleString('vi-VN');
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "Không xác định";
    return new Date(date).toLocaleDateString('vi-VN');
  };

  // Get recent transactions (last 5)
  const recentTransactions = transactions
    .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
    .slice(0, 5);

  return (
    <div className="row">
      <div className="col-12 col-lg-8">
        <Card>
          <CardHeader>
            <h5 className="mb-0">Biểu đồ dòng tiền</h5>
          </CardHeader>
          <CardContent>
            <div className="chart-container" style={{ position: "relative", height: "300px" }}>
              <canvas ref={chartRef} data-testid="cashflow-chart"></canvas>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <div className="col-12 col-lg-4">
        <Card>
          <CardHeader>
            <h5 className="mb-0">Giao dịch gần đây</h5>
          </CardHeader>
          <CardContent>
            <div className="transaction-list">
              {recentTransactions.map((transaction) => (
                <div 
                  key={transaction.id} 
                  className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom"
                  data-testid={`transaction-${transaction.id}`}
                >
                  <div>
                    <div className="fw-semibold" data-testid={`transaction-desc-${transaction.id}`}>
                      {transaction.description}
                    </div>
                    <small className="text-muted" data-testid={`transaction-date-${transaction.id}`}>
                      {formatDate(transaction.date)}
                    </small>
                  </div>
                  <div 
                    className={`fw-bold ${transaction.type === "income" ? "text-success" : "text-danger"}`}
                    data-testid={`transaction-amount-${transaction.id}`}
                  >
                    {transaction.type === "income" ? "+" : "-"}₫{formatAmount(transaction.amount)}
                  </div>
                </div>
              ))}
              
              {recentTransactions.length === 0 && (
                <div className="text-center py-4 text-muted" data-testid="empty-transactions">
                  Chưa có giao dịch nào
                </div>
              )}
            </div>
            
            <Button 
              variant="outline" 
              className="w-100 mt-3"
              data-testid="button-view-all-transactions"
            >
              Xem tất cả giao dịch
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
