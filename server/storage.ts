import { 
  type User, type InsertUser,
  type Card, type InsertCard,
  type Branch, type InsertBranch,
  type Staff, type InsertStaff,
  type Transaction, type InsertTransaction,
  type Kpi, type InsertKpi
} from "@shared/schema";
import { randomUUID, scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

// Use the same password hashing as auth.ts
const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

type SessionStore = session.Store & {
  get: (sid: string, callback: (err: any, session?: session.SessionData | null) => void) => void;
  set: (sid: string, session: session.SessionData, callback?: (err?: any) => void) => void;
  destroy: (sid: string, callback?: (err?: any) => void) => void;
};

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  
  // Card operations
  getCards(): Promise<Card[]>;
  getCard(id: string): Promise<Card | undefined>;
  createCard(card: InsertCard): Promise<Card>;
  updateCard(id: string, card: Partial<InsertCard>): Promise<Card | undefined>;
  deleteCard(id: string): Promise<boolean>;
  
  // Branch operations
  getBranches(): Promise<Branch[]>;
  getBranch(id: string): Promise<Branch | undefined>;
  createBranch(branch: InsertBranch): Promise<Branch>;
  updateBranch(id: string, branch: Partial<InsertBranch>): Promise<Branch | undefined>;
  
  // Staff operations
  getStaff(): Promise<Staff[]>;
  getStaffMember(id: string): Promise<Staff | undefined>;
  createStaffMember(staff: InsertStaff): Promise<Staff>;
  updateStaffMember(id: string, staff: Partial<InsertStaff>): Promise<Staff | undefined>;
  deleteStaffMember(id: string): Promise<boolean>;
  
  // Transaction operations
  getTransactions(): Promise<Transaction[]>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  
  // KPI operations
  getKpis(): Promise<Kpi[]>;
  createKpi(kpi: InsertKpi): Promise<Kpi>;
  
  // KPI operations
  getKpis(): Promise<Kpi[]>;
  getKpisByBranch(branchId: string): Promise<Kpi[]>;
  getKpisByPeriod(period: string, periodValue: string): Promise<Kpi[]>;
  createKpi(kpi: InsertKpi): Promise<Kpi>;
  updateKpi(id: string, kpi: Partial<InsertKpi>): Promise<Kpi | undefined>;
  calculateBranchKpi(branchId: string, period: string, periodValue: string): Promise<number>;
  
  // Session store
  sessionStore: SessionStore;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private cards: Map<string, Card>;
  private branches: Map<string, Branch>;
  private staff: Map<string, Staff>;
  private transactions: Map<string, Transaction>;
  private kpis: Map<string, Kpi>;
  public sessionStore: SessionStore;

  constructor() {
    this.users = new Map();
    this.cards = new Map();
    this.branches = new Map();
    this.staff = new Map();
    this.transactions = new Map();
    this.kpis = new Map();
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });
    
    // Initialize with some sample data
    this.initializeSampleData();
  }

  private async initializeSampleData() {
    // Create default admin user
    const hashedPassword = await hashPassword('admin123');
    
    const defaultAdmin: User = {
      id: 'admin-default-001',
      name: 'Admin',
      email: 'admin@phuan.com',
      password: hashedPassword,
      role: 'admin',
      status: 'active'
    };
    this.users.set(defaultAdmin.id, defaultAdmin);
    console.log('✅ Created default admin user: admin@phuan.com / admin123');

    // Create sample branches
    const branch1 = await this.createBranch({
      name: "Chi nhánh Quận 1",
      address: "123 Nguyễn Huệ, Q1",
      monthlyRevenue: "890000",
      staffCount: 8
    });
    
    const branch2 = await this.createBranch({
      name: "Chi nhánh Quận 3", 
      address: "456 Nam Kỳ Khởi Nghĩa, Q3",
      monthlyRevenue: "720000",
      staffCount: 6
    });

    // Create sample staff
    await this.createStaffMember({
      name: "Nguyễn Văn An",
      email: "nva@phuanduong.com",
      position: "Quản lý",
      branchId: branch1.id,
      equityPercentage: "2.5"
    });

    await this.createStaffMember({
      name: "Trần Thị Bình",
      email: "ttb@phuanduong.com", 
      position: "Nhân viên",
      branchId: branch2.id,
      equityPercentage: "1.0"
    });

    // Create sample cards
    await this.createCard({
      cardNumber: "1234-5678-9012-3456",
      cardType: "Gold",
      customerName: "Nguyễn Văn A",
      price: "50000000", // 50M VND
      remainingSessions: 10,
      status: "active"
    });

    await this.createCard({
      cardNumber: "1234-5678-9012-7890",
      cardType: "Silver", 
      customerName: "Trần Thị B",
      price: "20000000", // 20M VND
      remainingSessions: 5,
      status: "active"
    });

    // Create sample transactions
    await this.createTransaction({
      type: "income",
      amount: "150000",
      description: "Thanh toán thẻ VIP",
      branchId: branch1.id,
      cardId: Array.from(this.cards.values())[0]?.id
    });

    await this.createTransaction({
      type: "expense",
      amount: "50000",
      description: "Chi phí vận hành",
      branchId: branch1.id,
      cardId: null
    });

    // Create sample KPI data
    await this.createKpi({
      branchId: branch1.id,
      period: "month",
      periodValue: "2024-11",
      cardSales: 15,
      cardSalesRevenue: "450000000", // 450M VND
      revisitRate: "85.5", // 85.5%
      deviceRevenue: "120000000", // 120M VND
      totalRevenue: "570000000",
      expenses: "200000000",
      kpiScore: "88.5" // 88.5% KPI score
    });

    await this.createKpi({
      branchId: branch2.id,
      period: "month",
      periodValue: "2024-11", 
      cardSales: 8,
      cardSalesRevenue: "240000000", // 240M VND
      revisitRate: "65.2", // 65.2% - below target
      deviceRevenue: "80000000", // 80M VND
      totalRevenue: "320000000",
      expenses: "150000000",
      kpiScore: "68.5" // 68.5% KPI score - below 70% threshold
    });
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id, status: insertUser.status || "active" };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updateData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updateData };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Card operations
  async getCards(): Promise<Card[]> {
    return Array.from(this.cards.values());
  }

  async getCard(id: string): Promise<Card | undefined> {
    return this.cards.get(id);
  }

  async createCard(insertCard: InsertCard): Promise<Card> {
    const id = randomUUID();
    const card: Card = { 
      ...insertCard, 
      id,
      issuedDate: new Date(),
      lastCheckIn: null,
      status: insertCard.status || "active",
      ownerId: insertCard.ownerId || null,
      remainingSessions: insertCard.remainingSessions || 0,
      shareHistory: insertCard.shareHistory || "",
      connectionCommission: insertCard.connectionCommission || "8.0",
      vipSupport: insertCard.vipSupport || "5.0",
      currentShares: insertCard.currentShares || "0",
      maxoutLimit: insertCard.maxoutLimit || (parseFloat(insertCard.price) * 2.1).toString()
    };
    this.cards.set(id, card);
    return card;
  }

  async updateCard(id: string, updateData: Partial<InsertCard>): Promise<Card | undefined> {
    const card = this.cards.get(id);
    if (!card) return undefined;
    
    const updatedCard = { ...card, ...updateData };
    this.cards.set(id, updatedCard);
    return updatedCard;
  }

  async deleteCard(id: string): Promise<boolean> {
    return this.cards.delete(id);
  }

  // Branch operations
  async getBranches(): Promise<Branch[]> {
    return Array.from(this.branches.values());
  }

  async getBranch(id: string): Promise<Branch | undefined> {
    return this.branches.get(id);
  }

  async createBranch(insertBranch: InsertBranch): Promise<Branch> {
    const id = randomUUID();
    const branch: Branch = { 
      ...insertBranch, 
      id,
      monthlyRevenue: insertBranch.monthlyRevenue || "0",
      staffCount: insertBranch.staffCount || 0,
      currentKpi: insertBranch.currentKpi || "0",
      monthlyTarget: insertBranch.monthlyTarget || "0"
    };
    this.branches.set(id, branch);
    return branch;
  }

  async updateBranch(id: string, updateData: Partial<InsertBranch>): Promise<Branch | undefined> {
    const branch = this.branches.get(id);
    if (!branch) return undefined;
    
    const updatedBranch = { ...branch, ...updateData };
    this.branches.set(id, updatedBranch);
    return updatedBranch;
  }

  // Staff operations
  async getStaff(): Promise<Staff[]> {
    return Array.from(this.staff.values());
  }

  async getStaffMember(id: string): Promise<Staff | undefined> {
    return this.staff.get(id);
  }

  async createStaffMember(insertStaff: InsertStaff): Promise<Staff> {
    const id = randomUUID();
    const staffMember: Staff = { 
      ...insertStaff, 
      id,
      branchId: insertStaff.branchId || null,
      equityPercentage: insertStaff.equityPercentage || "0"
    };
    this.staff.set(id, staffMember);
    return staffMember;
  }

  async updateStaffMember(id: string, updateData: Partial<InsertStaff>): Promise<Staff | undefined> {
    const staffMember = this.staff.get(id);
    if (!staffMember) return undefined;
    
    const updatedStaff = { ...staffMember, ...updateData };
    this.staff.set(id, updatedStaff);
    return updatedStaff;
  }

  async deleteStaffMember(id: string): Promise<boolean> {
    return this.staff.delete(id);
  }

  // Transaction operations
  async getTransactions(): Promise<Transaction[]> {
    return Array.from(this.transactions.values());
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    return this.transactions.get(id);
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const transaction: Transaction = { 
      ...insertTransaction, 
      id,
      date: new Date(),
      branchId: insertTransaction.branchId || null,
      cardId: insertTransaction.cardId || null
    };
    this.transactions.set(id, transaction);
    return transaction;
  }

  // KPI operations
  async getKpis(): Promise<Kpi[]> {
    return Array.from(this.kpis.values());
  }

  async createKpi(insertKpi: InsertKpi): Promise<Kpi> {
    const id = randomUUID();
    const kpi: Kpi = { 
      ...insertKpi, 
      id,
      branchId: insertKpi.branchId || null,
      cardSales: insertKpi.cardSales || 0,
      cardSalesRevenue: insertKpi.cardSalesRevenue || "0",
      revisitRate: insertKpi.revisitRate || "0",
      deviceRevenue: insertKpi.deviceRevenue || "0",
      totalRevenue: insertKpi.totalRevenue || "0", 
      expenses: insertKpi.expenses || "0",
      kpiScore: insertKpi.kpiScore || "0",
      createdAt: new Date()
    };
    this.kpis.set(id, kpi);
    return kpi;
  }

  async getKpisByBranch(branchId: string): Promise<Kpi[]> {
    return Array.from(this.kpis.values()).filter(kpi => kpi.branchId === branchId);
  }

  async getKpisByPeriod(period: string, periodValue: string): Promise<Kpi[]> {
    return Array.from(this.kpis.values()).filter(
      kpi => kpi.period === period && kpi.periodValue === periodValue
    );
  }

  async updateKpi(id: string, updateData: Partial<InsertKpi>): Promise<Kpi | undefined> {
    const kpi = this.kpis.get(id);
    if (!kpi) {
      return undefined;
    }
    const updatedKpi = { ...kpi, ...updateData };
    this.kpis.set(id, updatedKpi);
    return updatedKpi;
  }

  async calculateBranchKpi(branchId: string, period: string, periodValue: string): Promise<number> {
    const kpis = await this.getKpisByBranch(branchId);
    const periodKpis = kpis.filter(kpi => kpi.period === period && kpi.periodValue === periodValue);
    
    if (periodKpis.length === 0) {
      return 0;
    }
    
    // Calculate weighted KPI score based on revenue, revisit rate, and device revenue
    const totalRevenue = periodKpis.reduce((sum, kpi) => sum + parseFloat(kpi.totalRevenue || "0"), 0);
    const avgRevisitRate = periodKpis.reduce((sum, kpi) => sum + parseFloat(kpi.revisitRate || "0"), 0) / periodKpis.length;
    const deviceRevenue = periodKpis.reduce((sum, kpi) => sum + parseFloat(kpi.deviceRevenue || "0"), 0);
    
    // Weighted score: 40% revenue performance, 30% revisit rate, 30% device revenue
    const branch = await this.getBranch(branchId);
    const target = parseFloat(branch?.monthlyTarget || "1000000"); // Default 1M target
    
    const revenueScore = Math.min(100, (totalRevenue / target) * 100);
    const revisitScore = Math.min(100, avgRevisitRate);
    const deviceScore = Math.min(100, (deviceRevenue / (target * 0.3)) * 100); // 30% of target for devices
    
    return Math.round((revenueScore * 0.4) + (revisitScore * 0.3) + (deviceScore * 0.3));
  }
}

export const storage = new MemStorage();
