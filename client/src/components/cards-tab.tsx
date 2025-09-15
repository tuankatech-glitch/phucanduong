import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type { Card as CardType, InsertCard } from "@shared/schema";

export default function CardsTab() {
  const { toast } = useToast();
  const [editingCard, setEditingCard] = useState<CardType | null>(null);
  const [formData, setFormData] = useState<InsertCard>({
    cardNumber: "",
    cardType: "",
    customerName: "",
    status: "active",
  });

  const { data: cards = [], isLoading } = useQuery<CardType[]>({
    queryKey: ["/api/cards"],
  });

  const createCardMutation = useMutation({
    mutationFn: async (cardData: InsertCard) => {
      const res = await apiRequest("POST", "/api/cards", cardData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cards"] });
      resetForm();
      toast({
        title: "Thành công",
        description: "Thẻ đã được tạo thành công",
      });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateCardMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertCard> }) => {
      const res = await apiRequest("PUT", `/api/cards/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cards"] });
      resetForm();
      toast({
        title: "Thành công", 
        description: "Thẻ đã được cập nhật thành công",
      });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteCardMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/cards/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cards"] });
      toast({
        title: "Thành công",
        description: "Thẻ đã được xóa thành công",
      });
    },
    onError: (error) => {
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      cardNumber: "",
      cardType: "",
      customerName: "",
      status: "active",
    });
    setEditingCard(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingCard) {
      updateCardMutation.mutate({ id: editingCard.id, data: formData });
    } else {
      createCardMutation.mutate(formData);
    }
  };

  const handleEdit = (card: CardType) => {
    setEditingCard(card);
    setFormData({
      cardNumber: card.cardNumber,
      cardType: card.cardType,
      customerName: card.customerName,
      status: card.status,
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa thẻ này?")) {
      deleteCardMutation.mutate(id);
    }
  };

  const getBadgeVariant = (cardType: string) => {
    switch (cardType) {
      case "VIP Gold":
        return "default"; // Will use yellow/warning color
      case "VIP Silver":
        return "secondary";
      default:
        return "outline";
    }
  };

  if (isLoading) {
    return <div>Đang tải...</div>;
  }

  return (
    <div className="row">
      <div className="col-12 col-md-4">
        <Card>
          <CardHeader className="d-flex flex-row align-items-center justify-content-between">
            <h5 className="mb-0">
              {editingCard ? "Chỉnh sửa thẻ" : "Quản lý thẻ"}
            </h5>
            {editingCard && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={resetForm}
                data-testid="button-cancel-edit"
              >
                Hủy
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} data-testid="card-form">
              <div className="mb-3">
                <Label htmlFor="cardNumber">Số thẻ</Label>
                <Input
                  id="cardNumber"
                  value={formData.cardNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, cardNumber: e.target.value }))}
                  placeholder="1234-5678-9012-3456"
                  required
                  data-testid="input-card-number"
                />
              </div>
              <div className="mb-3">
                <Label htmlFor="cardType">Loại thẻ</Label>
                <Select 
                  value={formData.cardType} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, cardType: value }))}
                >
                  <SelectTrigger data-testid="select-card-type">
                    <SelectValue placeholder="Chọn loại thẻ" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VIP Gold">VIP Gold</SelectItem>
                    <SelectItem value="VIP Silver">VIP Silver</SelectItem>
                    <SelectItem value="Member">Thành viên</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="mb-3">
                <Label htmlFor="customerName">Khách hàng</Label>
                <Input
                  id="customerName"
                  value={formData.customerName}
                  onChange={(e) => setFormData(prev => ({ ...prev, customerName: e.target.value }))}
                  placeholder="Nguyễn Văn A"
                  required
                  data-testid="input-customer-name"
                />
              </div>
              <div className="mb-3">
                <Label htmlFor="status">Trạng thái</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Hoạt động</SelectItem>
                    <SelectItem value="inactive">Tạm khóa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                type="submit" 
                className="w-100"
                disabled={createCardMutation.isPending || updateCardMutation.isPending}
                data-testid="button-submit-card"
              >
                {editingCard ? "Cập nhật thẻ" : "Tạo thẻ mới"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      
      <div className="col-12 col-md-8">
        <Card>
          <CardHeader>
            <h5 className="mb-0">Danh sách thẻ</h5>
          </CardHeader>
          <CardContent>
            <div className="table-responsive">
              <table className="table table-hover" data-testid="cards-table">
                <thead className="table-light">
                  <tr>
                    <th>Số thẻ</th>
                    <th>Khách hàng</th>
                    <th>Loại</th>
                    <th>Trạng thái</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {cards.map((card) => (
                    <tr key={card.id} data-testid={`card-row-${card.id}`}>
                      <td>****-****-****-{card.cardNumber.slice(-4)}</td>
                      <td>{card.customerName}</td>
                      <td>
                        <Badge variant={getBadgeVariant(card.cardType)}>
                          {card.cardType}
                        </Badge>
                      </td>
                      <td>
                        <Badge variant={card.status === "active" ? "default" : "secondary"}>
                          {card.status === "active" ? "Hoạt động" : "Tạm khóa"}
                        </Badge>
                      </td>
                      <td>
                        <Button
                          variant="outline"
                          size="sm"
                          className="me-1"
                          onClick={() => handleEdit(card)}
                          data-testid={`button-edit-${card.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(card.id)}
                          disabled={deleteCardMutation.isPending}
                          data-testid={`button-delete-${card.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {cards.length === 0 && (
                <div className="text-center py-4 text-muted" data-testid="empty-cards">
                  Chưa có thẻ nào được tạo
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
