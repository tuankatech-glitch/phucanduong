import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { BsDownload as Download, BsBarChart as BarChart } from "react-icons/bs";
import type { User, InsertUser } from "@shared/schema";

export default function AdminTab() {
  const { toast } = useToast();
  const [userFormData, setUserFormData] = useState<InsertUser>({
    email: "",
    password: "",
    name: "",
    role: "",
  });
  
  const [systemSettings, setSystemSettings] = useState({
    autoBackup: true,
    emailNotifications: true,
    maintenanceMode: false,
  });

  const createUserMutation = useMutation({
    mutationFn: async (userData: InsertUser) => {
      const res = await apiRequest("POST", "/api/register", userData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setUserFormData({
        email: "",
        password: "",
        name: "",
        role: "",
      });
      toast({
        title: "Thành công",
        description: "Người dùng đã được tạo thành công",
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

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createUserMutation.mutate(userFormData);
  };

  const handleDownloadBackup = () => {
    toast({
      title: "Đang tải xuống",
      description: "Backup đang được tạo và tải xuống...",
    });
  };

  const handleSystemReport = () => {
    toast({
      title: "Đang tạo báo cáo",
      description: "Báo cáo hệ thống đang được tạo...",
    });
  };

  return (
    <div className="row">
      <div className="col-12 col-md-6">
        <Card>
          <CardHeader>
            <h5 className="mb-0">Quản lý người dùng</h5>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUserSubmit} data-testid="user-form">
              <div className="mb-3">
                <Label htmlFor="userEmail">Email</Label>
                <Input
                  id="userEmail"
                  type="email"
                  value={userFormData.email}
                  onChange={(e) => setUserFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="user@phuanduong.com"
                  required
                  data-testid="input-user-email"
                />
              </div>
              
              <div className="mb-3">
                <Label htmlFor="userName">Họ và tên</Label>
                <Input
                  id="userName"
                  value={userFormData.name}
                  onChange={(e) => setUserFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Nguyễn Văn A"
                  required
                  data-testid="input-user-name"
                />
              </div>
              
              <div className="mb-3">
                <Label htmlFor="userPassword">Mật khẩu</Label>
                <Input
                  id="userPassword"
                  type="password"
                  value={userFormData.password}
                  onChange={(e) => setUserFormData(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="••••••••"
                  required
                  data-testid="input-user-password"
                />
              </div>
              
              <div className="mb-3">
                <Label htmlFor="userRole">Vai trò</Label>
                <Select 
                  value={userFormData.role} 
                  onValueChange={(value) => setUserFormData(prev => ({ ...prev, role: value }))}
                >
                  <SelectTrigger data-testid="select-user-role">
                    <SelectValue placeholder="Chọn vai trò" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="staff">Nhân viên</SelectItem>
                    <SelectItem value="customer">Khách hàng</SelectItem>
                    <SelectItem value="branch">Chi nhánh</SelectItem>
                    <SelectItem value="shareholder">Cổ đông</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button 
                type="submit" 
                className="w-100"
                disabled={createUserMutation.isPending}
                data-testid="button-create-user"
              >
                Tạo người dùng
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      
      <div className="col-12 col-md-6">
        <Card>
          <CardHeader>
            <h5 className="mb-0">Cấu hình hệ thống</h5>
          </CardHeader>
          <CardContent>
            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center">
                <span>Backup tự động</span>
                <Switch
                  checked={systemSettings.autoBackup}
                  onCheckedChange={(checked) => 
                    setSystemSettings(prev => ({ ...prev, autoBackup: checked }))
                  }
                  data-testid="switch-auto-backup"
                />
              </div>
            </div>
            
            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center">
                <span>Thông báo email</span>
                <Switch
                  checked={systemSettings.emailNotifications}
                  onCheckedChange={(checked) => 
                    setSystemSettings(prev => ({ ...prev, emailNotifications: checked }))
                  }
                  data-testid="switch-email-notifications"
                />
              </div>
            </div>
            
            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center">
                <span>Chế độ bảo trì</span>
                <Switch
                  checked={systemSettings.maintenanceMode}
                  onCheckedChange={(checked) => 
                    setSystemSettings(prev => ({ ...prev, maintenanceMode: checked }))
                  }
                  data-testid="switch-maintenance-mode"
                />
              </div>
            </div>
            
            <hr />
            
            <Button 
              variant="outline" 
              className="w-100 mb-2"
              onClick={handleDownloadBackup}
              data-testid="button-download-backup"
            >
              <Download className="me-2" />
              Tải xuống backup
            </Button>
            
            <Button 
              variant="outline" 
              className="w-100"
              onClick={handleSystemReport}
              data-testid="button-system-report"
            >
              <BarChart className="me-2" />
              Báo cáo hệ thống
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
