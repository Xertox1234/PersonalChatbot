import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  time,
  date,
  uuid,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table for authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default('patient'), // 'patient', 'family_caregiver', 'professional_caregiver'
  phoneNumber: varchar("phone_number"),
  dateOfBirth: date("date_of_birth"),
  emergencyContact: varchar("emergency_contact"),
  emergencyPhone: varchar("emergency_phone"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Care relationships for multi-patient management
export const careRelationships = pgTable("care_relationships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caregiverId: varchar("caregiver_id").references(() => users.id).notNull(),
  patientId: varchar("patient_id").references(() => users.id).notNull(),
  relationshipType: varchar("relationship_type").notNull(), // 'family', 'professional'
  permissions: jsonb("permissions").notNull().default('{}'),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Medications table
export const medications = pgTable("medications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  genericName: text("generic_name"),
  dosage: text("dosage").notNull(),
  strength: text("strength"),
  form: text("form"), // 'tablet', 'capsule', 'liquid', 'injection'
  color: text("color"),
  shape: text("shape"),
  instructions: text("instructions"),
  prescribedBy: text("prescribed_by"),
  pharmacy: text("pharmacy"),
  scheduleTimes: text("schedule_times").array(), // Array of time strings
  frequency: text("frequency"), // 'daily', 'twice_daily', 'weekly', etc.
  refillsRemaining: integer("refills_remaining").default(0),
  nextRefillDue: date("next_refill_due"),
  isActive: boolean("is_active").default(true),
  imageUrl: text("image_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Medication logs for tracking adherence
export const medicationLogs = pgTable("medication_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  medicationId: varchar("medication_id").references(() => medications.id).notNull(),
  patientId: varchar("patient_id").references(() => users.id).notNull(),
  scheduledTime: timestamp("scheduled_time").notNull(),
  takenAt: timestamp("taken_at"),
  status: varchar("status").notNull().default('scheduled'), // 'scheduled', 'taken', 'missed', 'skipped'
  confirmationMethod: varchar("confirmation_method"), // 'voice', 'manual', 'caregiver'
  confirmedBy: varchar("confirmed_by").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Appointments table
export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  providerName: text("provider_name"),
  providerType: text("provider_type"),
  appointmentDate: timestamp("appointment_date").notNull(),
  duration: integer("duration").default(60), // minutes
  location: text("location"),
  phoneNumber: varchar("phone_number"),
  status: varchar("status").notNull().default('scheduled'), // 'scheduled', 'completed', 'cancelled', 'no_show'
  reminderSent: boolean("reminder_sent").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Voice commands log
export const voiceCommands = pgTable("voice_commands", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  command: text("command").notNull(),
  intent: varchar("intent"), // 'take_medication', 'schedule_appointment', 'check_status'
  confidence: integer("confidence"), // 0-100
  processed: boolean("processed").default(false),
  result: jsonb("result"),
  createdAt: timestamp("created_at").defaultNow(),
});

// AI chat sessions
export const aiChatSessions = pgTable("ai_chat_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  patientId: varchar("patient_id").references(() => users.id),
  sessionType: varchar("session_type").notNull().default('general'), // 'medication_help', 'general', 'emergency'
  isActive: boolean("is_active").default(true),
  startedAt: timestamp("started_at").defaultNow(),
  endedAt: timestamp("ended_at"),
});

// AI chat messages
export const aiChatMessages = pgTable("ai_chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => aiChatSessions.id).notNull(),
  role: varchar("role").notNull(), // 'user', 'assistant'
  content: text("content").notNull(),
  messageType: varchar("message_type").default('text'), // 'text', 'voice', 'image'
  metadata: jsonb("metadata"),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Subscriptions table
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  type: varchar("type").notNull(), // 'personal', 'professional'
  status: varchar("status").notNull().default('trial'), // 'trial', 'active', 'inactive', 'cancelled'
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  trialEnd: timestamp("trial_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Households table for professional caregivers
export const households = pgTable("households", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subscriptionId: varchar("subscription_id").references(() => subscriptions.id).notNull(),
  name: text("name").notNull(),
  address: text("address"),
  contactPhone: varchar("contact_phone"),
  contactEmail: varchar("contact_email"),
  notes: text("notes"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Household members (links patients to households)
export const householdMembers = pgTable("household_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  householdId: varchar("household_id").references(() => households.id).notNull(),
  patientId: varchar("patient_id").references(() => users.id).notNull(),
  relationship: varchar("relationship"), // 'spouse', 'parent', 'sibling', etc.
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Billing history
export const billingHistory = pgTable("billing_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subscriptionId: varchar("subscription_id").references(() => subscriptions.id).notNull(),
  stripeInvoiceId: varchar("stripe_invoice_id"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency").notNull().default('usd'),
  description: text("description"),
  status: varchar("status").notNull(), // 'pending', 'paid', 'failed'
  billingPeriodStart: timestamp("billing_period_start"),
  billingPeriodEnd: timestamp("billing_period_end"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tours table for voice-guided tour content
export const tours = pgTable("tours", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  category: varchar("category").notNull(), // 'getting_started', 'medications', 'appointments', 'voice_commands'
  targetRole: varchar("target_role").notNull().default('patient'), // 'patient', 'family_caregiver', 'professional_caregiver', 'all'
  isActive: boolean("is_active").default(true),
  estimatedDuration: integer("estimated_duration").default(300), // seconds
  difficulty: varchar("difficulty").notNull().default('beginner'), // 'beginner', 'intermediate', 'advanced'
  prerequisites: text("prerequisites").array().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tour steps for individual guided tour segments
export const tourSteps = pgTable("tour_steps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tourId: varchar("tour_id").references(() => tours.id).notNull(),
  stepNumber: integer("step_number").notNull(),
  title: text("title").notNull(),
  spokenText: text("spoken_text").notNull(),
  targetSelector: varchar("target_selector"), // CSS selector for element to highlight
  highlightType: varchar("highlight_type").default('outline'), // 'outline', 'overlay', 'arrow', 'circle'
  position: varchar("position").default('auto'), // 'top', 'bottom', 'left', 'right', 'auto'
  waitForInteraction: boolean("wait_for_interaction").default(false),
  requiredAction: varchar("required_action"), // 'click', 'input', 'scroll', 'voice'
  voiceCommands: text("voice_commands").array().default(sql`'{}'::text[]`), // accepted voice commands for this step
  pauseDuration: integer("pause_duration").default(3000), // milliseconds to pause after speaking
  skipIfNotFound: boolean("skip_if_not_found").default(true),
  metadata: jsonb("metadata").default('{}'),
  createdAt: timestamp("created_at").defaultNow(),
});

// User tour progress tracking
export const userTourProgress = pgTable("user_tour_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  tourId: varchar("tour_id").references(() => tours.id).notNull(),
  status: varchar("status").notNull().default('not_started'), // 'not_started', 'in_progress', 'completed', 'skipped'
  currentStepNumber: integer("current_step_number").default(0),
  completedSteps: integer("completed_steps").array().default(sql`'{}'::integer[]`),
  skippedSteps: integer("skipped_steps").array().default(sql`'{}'::integer[]`),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  lastAccessedAt: timestamp("last_accessed_at").defaultNow(),
  totalDuration: integer("total_duration").default(0), // seconds spent in tour
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// TTS audio cache for tour narration
export const ttsAudioCache = pgTable("tts_audio_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  textHash: varchar("text_hash").notNull().unique(), // MD5 hash of the text content
  text: text("text").notNull(),
  voice: varchar("voice").notNull().default('alloy'), // OpenAI voice name
  speed: decimal("speed").notNull().default('1.0'),
  audioData: text("audio_data").notNull(), // Base64 encoded binary audio data
  mimeType: varchar("mime_type").notNull().default('audio/mpeg'),
  duration: integer("duration"), // Duration in milliseconds
  fileSize: integer("file_size"), // Size in bytes
  createdAt: timestamp("created_at").defaultNow(),
  lastUsedAt: timestamp("last_used_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  caregiverRelationships: many(careRelationships, { relationName: 'caregiver' }),
  patientRelationships: many(careRelationships, { relationName: 'patient' }),
  medications: many(medications),
  medicationLogs: many(medicationLogs),
  appointments: many(appointments),
  voiceCommands: many(voiceCommands),
  aiChatSessions: many(aiChatSessions),
  subscription: one(subscriptions),
  householdMemberships: many(householdMembers),
  tourProgress: many(userTourProgress),
}));

export const careRelationshipsRelations = relations(careRelationships, ({ one }) => ({
  caregiver: one(users, {
    fields: [careRelationships.caregiverId],
    references: [users.id],
    relationName: 'caregiver',
  }),
  patient: one(users, {
    fields: [careRelationships.patientId],
    references: [users.id],
    relationName: 'patient',
  }),
}));

export const medicationsRelations = relations(medications, ({ one, many }) => ({
  patient: one(users, {
    fields: [medications.patientId],
    references: [users.id],
  }),
  logs: many(medicationLogs),
}));

export const medicationLogsRelations = relations(medicationLogs, ({ one }) => ({
  medication: one(medications, {
    fields: [medicationLogs.medicationId],
    references: [medications.id],
  }),
  patient: one(users, {
    fields: [medicationLogs.patientId],
    references: [users.id],
  }),
  confirmedBy: one(users, {
    fields: [medicationLogs.confirmedBy],
    references: [users.id],
  }),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  patient: one(users, {
    fields: [appointments.patientId],
    references: [users.id],
  }),
}));

export const voiceCommandsRelations = relations(voiceCommands, ({ one }) => ({
  user: one(users, {
    fields: [voiceCommands.userId],
    references: [users.id],
  }),
}));

export const aiChatSessionsRelations = relations(aiChatSessions, ({ one, many }) => ({
  user: one(users, {
    fields: [aiChatSessions.userId],
    references: [users.id],
  }),
  patient: one(users, {
    fields: [aiChatSessions.patientId],
    references: [users.id],
  }),
  messages: many(aiChatMessages),
}));

export const aiChatMessagesRelations = relations(aiChatMessages, ({ one }) => ({
  session: one(aiChatSessions, {
    fields: [aiChatMessages.sessionId],
    references: [aiChatSessions.id],
  }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
  households: many(households),
  billingHistory: many(billingHistory),
}));

export const householdsRelations = relations(households, ({ one, many }) => ({
  subscription: one(subscriptions, {
    fields: [households.subscriptionId],
    references: [subscriptions.id],
  }),
  members: many(householdMembers),
}));

export const householdMembersRelations = relations(householdMembers, ({ one }) => ({
  household: one(households, {
    fields: [householdMembers.householdId],
    references: [households.id],
  }),
  patient: one(users, {
    fields: [householdMembers.patientId],
    references: [users.id],
  }),
}));

export const billingHistoryRelations = relations(billingHistory, ({ one }) => ({
  subscription: one(subscriptions, {
    fields: [billingHistory.subscriptionId],
    references: [subscriptions.id],
  }),
}));

export const toursRelations = relations(tours, ({ many }) => ({
  steps: many(tourSteps),
  userProgress: many(userTourProgress),
}));

export const tourStepsRelations = relations(tourSteps, ({ one }) => ({
  tour: one(tours, {
    fields: [tourSteps.tourId],
    references: [tours.id],
  }),
}));

export const userTourProgressRelations = relations(userTourProgress, ({ one }) => ({
  user: one(users, {
    fields: [userTourProgress.userId],
    references: [users.id],
  }),
  tour: one(tours, {
    fields: [userTourProgress.tourId],
    references: [tours.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export const upsertUserSchema = createInsertSchema(users).omit({ createdAt: true, updatedAt: true });
export const insertCareRelationshipSchema = createInsertSchema(careRelationships).omit({ id: true, createdAt: true });
export const insertMedicationSchema = createInsertSchema(medications).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMedicationLogSchema = createInsertSchema(medicationLogs).omit({ id: true, createdAt: true });
export const insertAppointmentSchema = createInsertSchema(appointments).omit({ id: true, createdAt: true, updatedAt: true });
export const insertVoiceCommandSchema = createInsertSchema(voiceCommands).omit({ id: true, createdAt: true });
export const insertAiChatSessionSchema = createInsertSchema(aiChatSessions).omit({ id: true, startedAt: true });
export const insertAiChatMessageSchema = createInsertSchema(aiChatMessages).omit({ id: true, timestamp: true });
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertHouseholdSchema = createInsertSchema(households).omit({ id: true, createdAt: true, updatedAt: true });
export const insertHouseholdMemberSchema = createInsertSchema(householdMembers).omit({ id: true, createdAt: true });
export const insertBillingHistorySchema = createInsertSchema(billingHistory).omit({ id: true, createdAt: true });
export const insertTourSchema = createInsertSchema(tours).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTourStepSchema = createInsertSchema(tourSteps).omit({ id: true, createdAt: true });
export const insertUserTourProgressSchema = createInsertSchema(userTourProgress).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTtsAudioCacheSchema = createInsertSchema(ttsAudioCache).omit({ id: true, createdAt: true, lastUsedAt: true });

// Types
export type User = typeof users.$inferSelect;
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type CareRelationship = typeof careRelationships.$inferSelect;
export type InsertCareRelationship = z.infer<typeof insertCareRelationshipSchema>;
export type Medication = typeof medications.$inferSelect;
export type InsertMedication = z.infer<typeof insertMedicationSchema>;
export type MedicationLog = typeof medicationLogs.$inferSelect;
export type InsertMedicationLog = z.infer<typeof insertMedicationLogSchema>;
export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type VoiceCommand = typeof voiceCommands.$inferSelect;
export type InsertVoiceCommand = z.infer<typeof insertVoiceCommandSchema>;
export type AiChatSession = typeof aiChatSessions.$inferSelect;
export type InsertAiChatSession = z.infer<typeof insertAiChatSessionSchema>;
export type AiChatMessage = typeof aiChatMessages.$inferSelect;
export type InsertAiChatMessage = z.infer<typeof insertAiChatMessageSchema>;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Household = typeof households.$inferSelect;
export type InsertHousehold = z.infer<typeof insertHouseholdSchema>;
export type HouseholdMember = typeof householdMembers.$inferSelect;
export type InsertHouseholdMember = z.infer<typeof insertHouseholdMemberSchema>;
export type BillingHistory = typeof billingHistory.$inferSelect;
export type InsertBillingHistory = z.infer<typeof insertBillingHistorySchema>;
export type Tour = typeof tours.$inferSelect;
export type InsertTour = z.infer<typeof insertTourSchema>;
export type TourStep = typeof tourSteps.$inferSelect;
export type InsertTourStep = z.infer<typeof insertTourStepSchema>;
export type UserTourProgress = typeof userTourProgress.$inferSelect;
export type InsertUserTourProgress = z.infer<typeof insertUserTourProgressSchema>;
export type TtsAudioCache = typeof ttsAudioCache.$inferSelect;
export type InsertTtsAudioCache = z.infer<typeof insertTtsAudioCacheSchema>;
