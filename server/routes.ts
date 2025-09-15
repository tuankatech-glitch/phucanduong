import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { insertCardSchema, insertBranchSchema, insertStaffSchema, insertTransactionSchema, insertKpiSchema, insertStaffKpiSchema, insertReferralSchema } from "@shared/schema";
import { z } from "zod";

// Profit sharing validation schema
const profitSharingValidationSchema = z.object({
  branchId: z.string().min(1, "Branch ID is required"),
  period: z.enum(["month", "quarter", "year"], { 
    errorMap: () => ({ message: "Period must be 'month', 'quarter', or 'year'" }) 
  }).default("month"),
  periodValue: z.string().min(1, "Period value is required").default("2024-11")
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  setupAuth(app);

  // Card routes
  app.get("/api/cards", async (req, res) => {
    try {
      const cards = await storage.getCards();
      res.json(cards);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cards" });
    }
  });

  app.post("/api/cards", async (req, res) => {
    try {
      const cardData = insertCardSchema.parse(req.body);
      const card = await storage.createCard(cardData);
      res.status(201).json(card);
    } catch (error) {
      res.status(400).json({ message: "Invalid card data" });
    }
  });

  app.put("/api/cards/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const card = await storage.updateCard(id, updateData);
      if (!card) {
        return res.status(404).json({ message: "Card not found" });
      }
      res.json(card);
    } catch (error) {
      res.status(400).json({ message: "Failed to update card" });
    }
  });

  app.delete("/api/cards/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteCard(id);
      if (!deleted) {
        return res.status(404).json({ message: "Card not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete card" });
    }
  });

  // Branch routes
  app.get("/api/branches", async (req, res) => {
    try {
      const branches = await storage.getBranches();
      res.json(branches);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch branches" });
    }
  });

  app.post("/api/branches", async (req, res) => {
    try {
      const branchData = insertBranchSchema.parse(req.body);
      const branch = await storage.createBranch(branchData);
      res.status(201).json(branch);
    } catch (error) {
      res.status(400).json({ message: "Invalid branch data" });
    }
  });

  // Staff routes
  app.get("/api/staff", async (req, res) => {
    try {
      const staff = await storage.getStaff();
      res.json(staff);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff" });
    }
  });

  app.post("/api/staff", async (req, res) => {
    try {
      const staffData = insertStaffSchema.parse(req.body);
      const staffMember = await storage.createStaffMember(staffData);
      res.status(201).json(staffMember);
    } catch (error) {
      res.status(400).json({ message: "Invalid staff data" });
    }
  });

  app.put("/api/staff/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const staffMember = await storage.updateStaffMember(id, updateData);
      if (!staffMember) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.json(staffMember);
    } catch (error) {
      res.status(400).json({ message: "Failed to update staff member" });
    }
  });

  app.delete("/api/staff/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteStaffMember(id);
      if (!deleted) {
        return res.status(404).json({ message: "Staff member not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete staff member" });
    }
  });

  // Transaction routes
  app.get("/api/transactions", async (req, res) => {
    try {
      const transactions = await storage.getTransactions();
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.post("/api/transactions", async (req, res) => {
    try {
      const transactionData = insertTransactionSchema.parse(req.body);
      const transaction = await storage.createTransaction(transactionData);
      
      // AUTOMATION: Automatically process referral commissions for income transactions
      const { referralCode } = req.body;
      if (referralCode && transaction.type === "income") {
        try {
          const referral = await storage.processFirstTransaction(referralCode, transaction.id);
          if (referral) {
            console.log(`✅ Automatically processed referral commission for code: ${referralCode}, transaction: ${transaction.id}`);
          }
        } catch (referralError) {
          // Log referral processing errors but don't fail the transaction
          console.error(`⚠️ Referral processing failed for code ${referralCode}:`, referralError instanceof Error ? referralError.message : 'Unknown error');
        }
      }
      
      res.status(201).json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Invalid transaction data" });
    }
  });

  // Dashboard metrics
  app.get("/api/dashboard/metrics", async (req, res) => {
    try {
      const transactions = await storage.getTransactions();
      const cards = await storage.getCards();
      const branches = await storage.getBranches();
      const staff = await storage.getStaff();

      // Calculate total revenue from income transactions
      const totalRevenue = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);

      const metrics = {
        totalRevenue: totalRevenue.toLocaleString('vi-VN'),
        activeCards: cards.filter(c => c.status === "active").length,
        branches: branches.length,
        staff: staff.length
      };

      res.json(metrics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard metrics" });
    }
  });

  // Revenue chart data
  app.get("/api/dashboard/revenue-chart", async (req, res) => {
    try {
      // Mock revenue data for 6 months
      const revenueData = {
        labels: ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6'],
        data: [120, 150, 180, 140, 200, 245]
      };
      res.json(revenueData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch revenue chart data" });
    }
  });

  // Business overview data for enhanced dashboard
  app.get("/api/dashboard/business-overview", async (req, res) => {
    try {
      const businessData = {
        quarterlyData: {
          labels: ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
          revenue: [1000, 1200, 950, 1100],
          expenses: [600, 720, 570, 660], 
          profitAfterTax: [300, 360, 285, 330]
        },
        cardMaxoutStatus: [
          { type: 'VIP Gold', current: 85, max: 100, percentage: 85 },
          { type: 'VIP Silver', current: 45, max: 75, percentage: 60 },
          { type: 'Member', current: 120, max: 200, percentage: 60 }
        ],
        profitAllocation: {
          roles: 49,
          operations: 30,
          expansion: 21
        },
        alerts: [
          { type: 'danger', message: 'Chi nhánh Quận 3 có KPI thấp (65%)', severity: 'high' },
          { type: 'warning', message: 'Thẻ VIP Gold sắp đạt giới hạn (85%)', severity: 'medium' }
        ],
        topBranches: [
          { rank: 1, name: 'Branch A', score: 95, kpi: 95 },
          { rank: 2, name: 'Branch B', score: 87, kpi: 87 },
          { rank: 3, name: 'Branch C', score: 82, kpi: 82 }
        ]
      };
      res.json(businessData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch business overview data" });
    }
  });

  // Check-in routes
  app.post("/api/cards/:id/checkin", async (req, res) => {
    try {
      const { id } = req.params;
      const { sessionType, notes } = req.body;
      
      const card = await storage.getCard(id);
      if (!card) {
        return res.status(404).json({ message: "Card not found" });
      }

      // Update card's remaining sessions and last check-in
      const updatedCard = await storage.updateCard(id, {
        remainingSessions: Math.max(0, (card.remainingSessions || 0) - 1)
      });
      
      res.json({ success: true, card: updatedCard, message: "Check-in successful" });
    } catch (error) {
      res.status(500).json({ message: "Failed to process check-in" });
    }
  });

  // Card types and pricing
  app.get("/api/cards/types", async (req, res) => {
    try {
      const cardTypes = [
        { type: "Standard", price: 2000000, maxSessions: 5 },
        { type: "Silver", price: 10000000, maxSessions: 15 },
        { type: "Gold", price: 30000000, maxSessions: 30 },
        { type: "Platinum", price: 70000000, maxSessions: 50 },
        { type: "Diamond", price: 100000000, maxSessions: 80 }
      ];
      res.json(cardTypes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch card types" });
    }
  });

  // Card benefits analysis
  app.get("/api/cards/:id/benefits", async (req, res) => {
    try {
      const { id } = req.params;
      const card = await storage.getCard(id);
      
      if (!card) {
        return res.status(404).json({ message: "Card not found" });
      }
      
      const price = parseFloat(card.price);
      const currentShares = parseFloat(card.currentShares || "0");
      const maxoutLimit = price * 2.1; // 210% of card value
      const shareValue = currentShares * 1000000; // 1M VND = 1 share
      
      let status = "active";
      if (shareValue >= maxoutLimit * 0.9) {
        status = "near_maxout";
      } else if (shareValue >= maxoutLimit) {
        status = "stopped";
      }
      
      const benefits = {
        cardId: id,
        cardType: card.cardType,
        price: price,
        currentShares: currentShares,
        shareValue: shareValue,
        maxoutLimit: maxoutLimit,
        maxoutPercentage: (shareValue / maxoutLimit) * 100,
        status: status,
        connectionCommission: parseFloat(card.connectionCommission || "8"),
        vipSupport: parseFloat(card.vipSupport || "5"),
        isNearMaxout: shareValue >= maxoutLimit * 0.9
      };
      
      res.json(benefits);
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate benefits" });
    }
  });

  // KPI routes (protected)
  app.get("/api/kpis", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const kpis = await storage.getKpis();
      res.json(kpis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch KPIs" });
    }
  });

  app.get("/api/kpis/branch/:branchId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { branchId } = req.params;
      const kpis = await storage.getKpisByBranch(branchId);
      res.json(kpis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch branch KPIs" });
    }
  });

  app.get("/api/kpis/period/:period/:periodValue", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { period, periodValue } = req.params;
      const kpis = await storage.getKpisByPeriod(period, periodValue);
      res.json(kpis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch period KPIs" });
    }
  });

  // Branch performance and ranking (protected)
  app.get("/api/branches/performance", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { period = "month", periodValue = "2024-11" } = req.query;
      const branches = await storage.getBranches();
      const branchPerformance = [];
      
      for (const branch of branches) {
        const kpiScore = await storage.calculateBranchKpi(branch.id, period as string, periodValue as string);
        const kpis = await storage.getKpisByBranch(branch.id);
        const currentKpis = kpis.filter(k => k.period === period && k.periodValue === periodValue);
        
        branchPerformance.push({
          ...branch,
          kpiScore,
          cardSales: currentKpis.reduce((sum, k) => sum + (k.cardSales || 0), 0),
          revisitRate: currentKpis.length > 0 ? 
            currentKpis.reduce((sum, k) => sum + parseFloat(k.revisitRate || "0"), 0) / currentKpis.length : 0,
          deviceRevenue: currentKpis.reduce((sum, k) => sum + parseFloat(k.deviceRevenue || "0"), 0),
          totalRevenue: currentKpis.reduce((sum, k) => sum + parseFloat(k.totalRevenue || "0"), 0),
          isUnderperforming: kpiScore < 70
        });
      }
      
      // Sort by KPI score descending for ranking
      branchPerformance.sort((a, b) => b.kpiScore - a.kpiScore);
      
      res.json(branchPerformance);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch branch performance" });
    }
  });

  // KPI alerts for underperforming branches (protected)
  app.get("/api/kpis/alerts", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { period = "month", periodValue = "2024-11" } = req.query;
      const branches = await storage.getBranches();
      const alerts = [];
      
      for (const branch of branches) {
        const kpiScore = await storage.calculateBranchKpi(branch.id, period as string, periodValue as string);
        
        if (kpiScore < 70) {
          alerts.push({
            type: "danger",
            severity: kpiScore < 50 ? "critical" : "high",
            message: `Chi nhánh ${branch.name} có KPI thấp (${kpiScore}%)`,
            branchId: branch.id,
            branchName: branch.name,
            kpiScore: kpiScore
          });
        } else if (kpiScore < 80) {
          alerts.push({
            type: "warning",
            severity: "medium",
            message: `Chi nhánh ${branch.name} cần cải thiện KPI (${kpiScore}%)`,
            branchId: branch.id,
            branchName: branch.name,
            kpiScore: kpiScore
          });
        }
      }
      
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch KPI alerts" });
    }
  });

  // Create new KPI record (protected)
  app.post("/api/kpis", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const kpiData = insertKpiSchema.parse(req.body);
      const kpi = await storage.createKpi(kpiData);
      res.status(201).json(kpi);
    } catch (error) {
      res.status(400).json({ message: "Invalid KPI data" });
    }
  });

  // Profit sharing validation (protected)
  app.post("/api/profit-sharing/validate", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      // Validate request body with Zod schema
      const validationResult = profitSharingValidationSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: "Invalid request data", 
          errors: validationResult.error.issues.map(issue => ({
            field: issue.path.join('.'),
            message: issue.message
          }))
        });
      }
      
      const { branchId, period, periodValue } = validationResult.data;
      
      const branch = await storage.getBranch(branchId);
      if (!branch) {
        return res.status(404).json({ message: "Branch not found" });
      }
      
      const kpiScore = await storage.calculateBranchKpi(branchId, period, periodValue);
      const isEligible = kpiScore >= 70;
      
      const validation = {
        branchId,
        branchName: branch.name,
        kpiScore,
        threshold: 70,
        isEligible,
        period,
        periodValue,
        message: isEligible ? 
          `Chi nhánh ${branch.name} đủ điều kiện chia sẻ lợi nhuận (KPI: ${kpiScore}%)` :
          `Chi nhánh ${branch.name} không đủ điều kiện chia sẻ lợi nhuận (KPI: ${kpiScore}% < 70%)`
      };
      
      res.json(validation);
    } catch (error) {
      console.error("Error validating profit sharing eligibility:", error);
      res.status(500).json({ message: "Failed to validate profit sharing eligibility" });
    }
  });

  // Staff KPI routes (protected)
  app.get("/api/staff-kpis", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const staffKpis = await storage.getStaffKpis();
      res.json(staffKpis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff KPIs" });
    }
  });

  app.get("/api/staff-kpis/staff/:staffId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { staffId } = req.params;
      const staffKpis = await storage.getStaffKpisByStaff(staffId);
      res.json(staffKpis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff KPIs" });
    }
  });

  app.get("/api/staff-kpis/period/:period/:periodValue", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { period, periodValue } = req.params;
      const staffKpis = await storage.getStaffKpisByPeriod(period, periodValue);
      res.json(staffKpis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch staff KPIs for period" });
    }
  });

  app.post("/api/staff-kpis", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const staffKpiData = insertStaffKpiSchema.parse(req.body);
      const staffKpi = await storage.createStaffKpi(staffKpiData);
      res.status(201).json(staffKpi);
    } catch (error) {
      res.status(400).json({ message: "Invalid staff KPI data" });
    }
  });

  app.put("/api/staff-kpis/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { id } = req.params;
      const updateData = req.body;
      const staffKpi = await storage.updateStaffKpi(id, updateData);
      if (!staffKpi) {
        return res.status(404).json({ message: "Staff KPI not found" });
      }
      res.json(staffKpi);
    } catch (error) {
      res.status(500).json({ message: "Failed to update staff KPI" });
    }
  });

  // Staff KPI calculation and share processing
  app.get("/api/staff-kpis/calculate/:staffId/:period/:periodValue", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { staffId, period, periodValue } = req.params;
      const points = await storage.calculateStaffKpiPoints(staffId, period, periodValue);
      const slotsEarned = Math.floor(points / 50); // ≥50 points = 1 slot
      const sharesEarned = slotsEarned * 50; // 1 slot = 50 shares
      
      res.json({
        staffId,
        period,
        periodValue,
        totalPoints: points,
        slotsEarned,
        sharesEarned,
        isEligible: points >= 50
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate staff KPI points" });
    }
  });

  app.post("/api/staff-kpis/process-quarterly-shares", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { period, periodValue } = req.body;
      
      if (!period || !periodValue) {
        return res.status(400).json({ message: "Period and periodValue are required" });
      }
      
      await storage.processQuarterlyShares(period, periodValue);
      res.json({ 
        message: `Successfully processed quarterly shares for ${period} ${periodValue}`,
        period,
        periodValue
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to process quarterly shares" });
    }
  });

  // Referral routes (protected)
  app.get("/api/referrals", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const referrals = await storage.getReferrals();
      res.json(referrals);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch referrals" });
    }
  });

  app.get("/api/referrals/referrer/:referrerId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { referrerId } = req.params;
      const referrals = await storage.getReferralsByReferrer(referrerId);
      
      // Calculate summary statistics
      const totalReferrals = referrals.length;
      const totalContributionValue = referrals.reduce((sum, r) => sum + parseFloat(r.contributionValue || "0"), 0);
      const totalCommissionEarned = referrals.reduce((sum, r) => sum + parseFloat(r.commissionAmount || "0"), 0);
      const totalCommissionPaid = referrals.reduce((sum, r) => sum + parseFloat(r.commissionPaid || "0"), 0);
      const pendingCommission = totalCommissionEarned - totalCommissionPaid;
      
      res.json({
        referrals,
        summary: {
          totalReferrals,
          totalContributionValue,
          totalCommissionEarned,
          totalCommissionPaid,
          pendingCommission
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch referrals by referrer" });
    }
  });

  app.get("/api/referrals/code/:referralCode", async (req, res) => {
    try {
      const { referralCode } = req.params;
      const referral = await storage.getReferralByCode(referralCode);
      
      if (!referral) {
        return res.status(404).json({ message: "Referral code not found" });
      }
      
      res.json(referral);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch referral by code" });
    }
  });

  app.post("/api/referrals", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const referralData = insertReferralSchema.parse(req.body);
      const referral = await storage.createReferral(referralData);
      res.status(201).json(referral);
    } catch (error) {
      res.status(400).json({ message: "Invalid referral data" });
    }
  });

  app.put("/api/referrals/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { id } = req.params;
      const updateData = req.body;
      const referral = await storage.updateReferral(id, updateData);
      if (!referral) {
        return res.status(404).json({ message: "Referral not found" });
      }
      res.json(referral);
    } catch (error) {
      res.status(500).json({ message: "Failed to update referral" });
    }
  });

  // Generate referral code for staff
  app.post("/api/referrals/generate-code", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { staffId } = req.body;
      
      if (!staffId) {
        return res.status(400).json({ message: "Staff ID is required" });
      }
      
      const referralCode = await storage.generateReferralCode(staffId);
      res.json({ 
        staffId,
        referralCode,
        referralUrl: `${req.protocol}://${req.get('host')}/referral/${referralCode}`
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate referral code" });
    }
  });

  // Calculate referral commission
  app.get("/api/referrals/commission/:referralId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { referralId } = req.params;
      const commission = await storage.calculateReferralCommission(referralId);
      res.json({ referralId, commission });
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate referral commission" });
    }
  });

  // Process first transaction for referral - SECURED: No client-controlled amounts
  app.post("/api/referrals/process-transaction", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const { referralCode, transactionId } = req.body;
      
      if (!referralCode || !transactionId) {
        return res.status(400).json({ 
          message: "Missing required fields: referralCode, transactionId" 
        });
      }
      
      const referral = await storage.processFirstTransaction(referralCode, transactionId);
      if (!referral) {
        return res.status(404).json({ message: "Referral code not found" });
      }
      
      res.json(referral);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to process first transaction";
      res.status(400).json({ message: errorMessage });
    }
  });

  // Mark commission as paid - SECURED: Admin/Finance only
  app.post("/api/referrals/:referralId/mark-paid", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // AUTHORIZATION: Only admin and finance roles can process payments
    const user = req.user as any;
    if (!user || (user.role !== 'admin' && user.role !== 'finance')) {
      return res.status(403).json({ message: "Access denied. Only admin and finance users can process commission payments." });
    }
    
    try {
      const { referralId } = req.params;
      const { paidAmount } = req.body;
      
      if (typeof paidAmount !== 'number' || paidAmount <= 0) {
        return res.status(400).json({ message: "Invalid paid amount" });
      }
      
      const referral = await storage.markCommissionPaid(referralId, paidAmount);
      if (!referral) {
        return res.status(404).json({ message: "Referral not found" });
      }
      
      res.json(referral);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to mark commission as paid";
      res.status(400).json({ message: errorMessage });
    }
  });

  // Process all commission payments for a referrer - SECURED: Admin/Finance only
  app.post("/api/referrals/process-payments/:referrerId", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // AUTHORIZATION: Only admin and finance roles can process payments
    const user = req.user as any;
    if (!user || (user.role !== 'admin' && user.role !== 'finance')) {
      return res.status(403).json({ message: "Access denied. Only admin and finance users can process commission payments." });
    }
    
    try {
      const { referrerId } = req.params;
      const totalPaid = await storage.processCommissionPayments(referrerId);
      
      res.json({ 
        referrerId,
        totalPaid,
        message: `Successfully processed commission payments totaling ${totalPaid.toLocaleString('vi-VN')} VND`
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to process commission payments";
      res.status(500).json({ message: errorMessage });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
