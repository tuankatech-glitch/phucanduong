import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { BsBuilding as Building, BsCreditCard as CreditCard, BsPeople as People, BsCashStack as CashStack } from "react-icons/bs";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, navigate] = useLocation();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    role: "",
  });

  // Redirect if already logged in
  if (user) {
    navigate("/");
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLogin) {
      loginMutation.mutate({
        username: formData.email, // Using email as username
        password: formData.password,
      });
    } else {
      registerMutation.mutate({
        email: formData.email,
        password: formData.password,
        name: formData.name,
        role: formData.role,
      });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen d-flex align-items-center justify-content-center" 
         style={{ background: "linear-gradient(135deg, var(--primary-light), var(--primary-color))" }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-md-10 col-lg-8">
            <div className="row">
              {/* Left side - Form */}
              <div className="col-12 col-lg-6">
                <Card className="login-card border-0 shadow-lg">
                  <CardHeader className="text-center pb-4">
                    <div className="d-flex align-items-center justify-content-center mb-3">
                      <Building className="me-2" style={{ color: "var(--primary-color)", fontSize: "2rem" }} />
                      <h2 className="fw-bold mb-0" style={{ color: "var(--primary-color)" }}>
                        Phúc An Đường
                      </h2>
                    </div>
                    <p className="text-muted">
                      {isLogin ? "Đăng nhập vào hệ thống" : "Tạo tài khoản mới"}
                    </p>
                  </CardHeader>
                  
                  <CardContent className="p-4">
                    <form onSubmit={handleSubmit} data-testid="auth-form">
                      <div className="mb-3">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          type="email"
                          id="email"
                          value={formData.email}
                          onChange={(e) => handleInputChange("email", e.target.value)}
                          placeholder="admin@phuanduong.com"
                          required
                          className="form-control-lg"
                          style={{ borderRadius: "12px", minHeight: "48px" }}
                          data-testid="input-email"
                        />
                      </div>
                      
                      <div className="mb-3">
                        <Label htmlFor="password">Mật khẩu</Label>
                        <Input
                          type="password"
                          id="password"
                          value={formData.password}
                          onChange={(e) => handleInputChange("password", e.target.value)}
                          placeholder="••••••••"
                          required
                          className="form-control-lg"
                          style={{ borderRadius: "12px", minHeight: "48px" }}
                          data-testid="input-password"
                        />
                      </div>

                      {!isLogin && (
                        <div className="mb-3">
                          <Label htmlFor="name">Họ và tên</Label>
                          <Input
                            type="text"
                            id="name"
                            value={formData.name}
                            onChange={(e) => handleInputChange("name", e.target.value)}
                            placeholder="Nguyễn Văn A"
                            required
                            className="form-control-lg"
                            style={{ borderRadius: "12px", minHeight: "48px" }}
                            data-testid="input-name"
                          />
                        </div>
                      )}
                      
                      <div className="mb-4">
                        <Label htmlFor="role">Vai trò</Label>
                        <Select 
                          value={formData.role} 
                          onValueChange={(value) => handleInputChange("role", value)}
                          required
                        >
                          <SelectTrigger 
                            className="form-control-lg"
                            style={{ borderRadius: "12px", minHeight: "48px" }}
                            data-testid="select-role"
                          >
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
                        className="w-100 mb-3 btn-primary"
                        style={{ borderRadius: "12px", minHeight: "48px" }}
                        disabled={loginMutation.isPending || registerMutation.isPending}
                        data-testid="button-submit"
                      >
                        {isLogin ? "Đăng nhập" : "Đăng ký"}
                      </Button>
                      
                      <div className="text-center">
                        <button
                          type="button"
                          className="btn btn-link p-0"
                          onClick={() => setIsLogin(!isLogin)}
                          style={{ color: "var(--primary-color)" }}
                          data-testid="button-toggle-mode"
                        >
                          {isLogin ? "Chưa có tài khoản? Đăng ký" : "Đã có tài khoản? Đăng nhập"}
                        </button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </div>
              
              {/* Right side - Hero */}
              <div className="col-12 col-lg-6 d-flex align-items-center">
                <div className="text-center text-white p-4">
                  <h1 className="display-4 fw-bold mb-4">
                    Hệ thống quản lý doanh nghiệp
                  </h1>
                  <p className="lead mb-4">
                    Quản lý toàn diện các hoạt động kinh doanh, từ thẻ khách hàng, 
                    chi nhánh, nhân viên đến dòng tiền và KPI.
                  </p>
                  <div className="row text-center">
                    <div className="col-6 col-md-3">
                      <div className="mb-2">
                        <CreditCard className="display-6" />
                      </div>
                      <small>Quản lý thẻ</small>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="mb-2">
                        <Building className="display-6" />
                      </div>
                      <small>Chi nhánh</small>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="mb-2">
                        <People className="display-6" />
                      </div>
                      <small>Nhân viên</small>
                    </div>
                    <div className="col-6 col-md-3">
                      <div className="mb-2">
                        <CashStack className="display-6" />
                      </div>
                      <small>Dòng tiền</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
