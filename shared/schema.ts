import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull(), // admin, staff, customer, branch, shareholder
  name: text("name").notNull(),
  status: text("status").notNull().default("active"), // active, inactive
});

export const cards = pgTable("cards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cardNumber: text("card_number").notNull().unique(),
  cardType: text("card_type").notNull(), // Standard, Silver, Gold, Platinum, Diamond
  customerName: text("customer_name").notNull(),
  ownerId: varchar("owner_id").references(() => users.id),
  status: text("status").notNull().default("active"), // active, inactive, shared, near_maxout, stopped
  price: decimal("price", { precision: 15, scale: 2 }).notNull(), // Card price in VND
  remainingSessions: integer("remaining_sessions").default(0),
  shareHistory: text("share_history").default(""), // JSON string of share records
  connectionCommission: decimal("connection_commission", { precision: 5, scale: 2 }).default("8.0"), // 8%
  vipSupport: decimal("vip_support", { precision: 5, scale: 2 }).default("5.0"), // 5%
  currentShares: decimal("current_shares", { precision: 15, scale: 2 }).default("0"), // Current share value
  maxoutLimit: decimal("maxout_limit", { precision: 15, scale: 2 }).default("0"), // 210% of card price
  issuedDate: timestamp("issued_date").defaultNow(),
  lastCheckIn: timestamp("last_check_in"),
});

export const checkIns = pgTable("check_ins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cardId: varchar("card_id").references(() => cards.id),
  checkInDate: timestamp("check_in_date").defaultNow(),
  sessionType: text("session_type").notNull(), // therapy, consultation, etc
  notes: text("notes"),
});

export const branches = pgTable("branches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address").notNull(),
  monthlyRevenue: decimal("monthly_revenue", { precision: 15, scale: 2 }).default("0"),
  staffCount: integer("staff_count").default(0),
});

export const staff = pgTable("staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  position: text("position").notNull(),
  branchId: varchar("branch_id").references(() => branches.id),
  equityPercentage: decimal("equity_percentage", { precision: 5, scale: 2 }).default("0"),
});

export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // income, expense
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  description: text("description").notNull(),
  branchId: varchar("branch_id").references(() => branches.id),
  cardId: varchar("card_id").references(() => cards.id),
  date: timestamp("date").defaultNow(),
});

export const kpis = pgTable("kpis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  branchId: varchar("branch_id").references(() => branches.id),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  revenue: decimal("revenue", { precision: 15, scale: 2 }).notNull(),
  expenses: decimal("expenses", { precision: 15, scale: 2 }).notNull(),
  profit: decimal("profit", { precision: 15, scale: 2 }).notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertCardSchema = createInsertSchema(cards).omit({
  id: true,
  issuedDate: true,
  lastCheckIn: true,
});

export const insertCheckInSchema = createInsertSchema(checkIns).omit({
  id: true,
  checkInDate: true,
});

export const insertBranchSchema = createInsertSchema(branches).omit({
  id: true,
});

export const insertStaffSchema = createInsertSchema(staff).omit({
  id: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  date: true,
});

export const insertKpiSchema = createInsertSchema(kpis).omit({
  id: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertCard = z.infer<typeof insertCardSchema>;
export type Card = typeof cards.$inferSelect;

export type InsertCheckIn = z.infer<typeof insertCheckInSchema>;
export type CheckIn = typeof checkIns.$inferSelect;

export type InsertBranch = z.infer<typeof insertBranchSchema>;
export type Branch = typeof branches.$inferSelect;

export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type Staff = typeof staff.$inferSelect;

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export type InsertKpi = z.infer<typeof insertKpiSchema>;
export type Kpi = typeof kpis.$inferSelect;
