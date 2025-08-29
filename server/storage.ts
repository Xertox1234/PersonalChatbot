import {
  users,
  careRelationships,
  medications,
  medicationLogs,
  appointments,
  voiceCommands,
  aiChatSessions,
  aiChatMessages,
  subscriptions,
  households,
  householdMembers,
  billingHistory,
  tours,
  tourSteps,
  userTourProgress,
  type User,
  type UpsertUser,
  type CareRelationship,
  type InsertCareRelationship,
  type Medication,
  type InsertMedication,
  type MedicationLog,
  type InsertMedicationLog,
  type Appointment,
  type InsertAppointment,
  type VoiceCommand,
  type InsertVoiceCommand,
  type AiChatSession,
  type InsertAiChatSession,
  type AiChatMessage,
  type InsertAiChatMessage,
  type Subscription,
  type InsertSubscription,
  type Household,
  type InsertHousehold,
  type HouseholdMember,
  type InsertHouseholdMember,
  type BillingHistory,
  type InsertBillingHistory,
  type Tour,
  type InsertTour,
  type TourStep,
  type InsertTourStep,
  type UserTourProgress,
  type InsertUserTourProgress,
  ttsAudioCache,
  type TtsAudioCache,
  type InsertTtsAudioCache,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, gte, lte } from "drizzle-orm";
import { createHash } from "crypto";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Care relationship operations
  createCareRelationship(relationship: InsertCareRelationship): Promise<CareRelationship>;
  getCareRelationships(caregiverId: string): Promise<Array<CareRelationship & { patient: User }>>;
  getPatientCaregivers(patientId: string): Promise<Array<CareRelationship & { caregiver: User }>>;
  
  // Medication operations
  createMedication(medication: InsertMedication): Promise<Medication>;
  getPatientMedications(patientId: string): Promise<Medication[]>;
  updateMedication(id: string, medication: Partial<InsertMedication>): Promise<Medication>;
  deleteMedication(id: string): Promise<void>;
  
  // Medication log operations
  createMedicationLog(log: InsertMedicationLog): Promise<MedicationLog>;
  getPatientMedicationLogs(patientId: string, date?: Date): Promise<Array<MedicationLog & { medication: Medication }>>;
  updateMedicationLog(id: string, log: Partial<InsertMedicationLog>): Promise<MedicationLog>;
  
  // Appointment operations
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  getPatientAppointments(patientId: string): Promise<Appointment[]>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>;
  
  // Voice command operations
  createVoiceCommand(command: InsertVoiceCommand): Promise<VoiceCommand>;
  getUserVoiceCommands(userId: string): Promise<VoiceCommand[]>;
  
  // AI chat operations
  createChatSession(session: InsertAiChatSession): Promise<AiChatSession>;
  getChatSession(id: string): Promise<AiChatSession | undefined>;
  createChatMessage(message: InsertAiChatMessage): Promise<AiChatMessage>;
  getSessionMessages(sessionId: string): Promise<AiChatMessage[]>;
  
  // Subscription operations
  getUserSubscription(userId: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: string, subscription: Partial<InsertSubscription>): Promise<Subscription>;
  
  // Household operations
  createHousehold(household: InsertHousehold): Promise<Household>;
  getSubscriptionHouseholds(subscriptionId: string): Promise<Household[]>;
  addHouseholdMember(member: InsertHouseholdMember): Promise<HouseholdMember>;
  getHouseholdMembers(householdId: string): Promise<Array<HouseholdMember & { patient: User }>>;
  getPatientHouseholds(patientId: string): Promise<Array<HouseholdMember & { household: Household }>>;
  
  // Tour operations
  createTour(tour: InsertTour): Promise<Tour>;
  getTours(targetRole?: string): Promise<Array<Tour & { steps: TourStep[] }>>;
  getTour(id: string): Promise<(Tour & { steps: TourStep[] }) | undefined>;
  createTourStep(step: InsertTourStep): Promise<TourStep>;
  getTourSteps(tourId: string): Promise<TourStep[]>;
  updateTourStep(id: string, step: Partial<InsertTourStep>): Promise<TourStep>;
  deleteTourStep(id: string): Promise<void>;
  
  // User tour progress operations
  getUserTourProgress(userId: string, tourId?: string): Promise<UserTourProgress[]>;
  createTourProgress(progress: InsertUserTourProgress): Promise<UserTourProgress>;
  updateTourProgress(id: string, progress: Partial<InsertUserTourProgress>): Promise<UserTourProgress>;
  completeTourStep(userId: string, tourId: string, stepNumber: number): Promise<UserTourProgress>;
  
  // TTS audio cache operations
  getTtsAudio(textHash: string): Promise<TtsAudioCache | undefined>;
  cacheTtsAudio(cache: InsertTtsAudioCache): Promise<TtsAudioCache>;
  updateTtsAudioLastUsed(textHash: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Care relationship operations
  async createCareRelationship(relationship: InsertCareRelationship): Promise<CareRelationship> {
    const [result] = await db
      .insert(careRelationships)
      .values(relationship)
      .returning();
    return result;
  }

  async getCareRelationships(caregiverId: string): Promise<Array<CareRelationship & { patient: User }>> {
    return await db
      .select()
      .from(careRelationships)
      .innerJoin(users, eq(careRelationships.patientId, users.id))
      .where(and(
        eq(careRelationships.caregiverId, caregiverId),
        eq(careRelationships.isActive, true)
      ))
      .then(results => results.map(row => ({
        ...row.care_relationships,
        patient: row.users
      })));
  }

  async getPatientCaregivers(patientId: string): Promise<Array<CareRelationship & { caregiver: User }>> {
    return await db
      .select()
      .from(careRelationships)
      .innerJoin(users, eq(careRelationships.caregiverId, users.id))
      .where(and(
        eq(careRelationships.patientId, patientId),
        eq(careRelationships.isActive, true)
      ))
      .then(results => results.map(row => ({
        ...row.care_relationships,
        caregiver: row.users
      })));
  }

  // Medication operations
  async createMedication(medication: InsertMedication): Promise<Medication> {
    const [result] = await db
      .insert(medications)
      .values(medication)
      .returning();
    return result;
  }

  async getPatientMedications(patientId: string): Promise<Medication[]> {
    return await db
      .select()
      .from(medications)
      .where(and(
        eq(medications.patientId, patientId),
        eq(medications.isActive, true)
      ))
      .orderBy(asc(medications.name));
  }

  async updateMedication(id: string, medication: Partial<InsertMedication>): Promise<Medication> {
    const [result] = await db
      .update(medications)
      .set({ ...medication, updatedAt: new Date() })
      .where(eq(medications.id, id))
      .returning();
    return result;
  }

  async deleteMedication(id: string): Promise<void> {
    await db
      .update(medications)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(medications.id, id));
  }

  // Medication log operations
  async createMedicationLog(log: InsertMedicationLog): Promise<MedicationLog> {
    const [result] = await db
      .insert(medicationLogs)
      .values(log)
      .returning();
    return result;
  }

  async getPatientMedicationLogs(patientId: string, date?: Date): Promise<Array<MedicationLog & { medication: Medication }>> {
    let query = db
      .select()
      .from(medicationLogs)
      .innerJoin(medications, eq(medicationLogs.medicationId, medications.id))
      .where(eq(medicationLogs.patientId, patientId));

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      
      query = db
        .select()
        .from(medicationLogs)
        .innerJoin(medications, eq(medicationLogs.medicationId, medications.id))
        .where(and(
          eq(medicationLogs.patientId, patientId),
          gte(medicationLogs.scheduledTime, startOfDay),
          lte(medicationLogs.scheduledTime, endOfDay)
        ));
    }

    return await query
      .orderBy(asc(medicationLogs.scheduledTime))
      .then(results => results.map(row => ({
        ...row.medication_logs,
        medication: row.medications
      })));
  }

  async updateMedicationLog(id: string, log: Partial<InsertMedicationLog>): Promise<MedicationLog> {
    const [result] = await db
      .update(medicationLogs)
      .set(log)
      .where(eq(medicationLogs.id, id))
      .returning();
    return result;
  }

  // Appointment operations
  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const [result] = await db
      .insert(appointments)
      .values(appointment)
      .returning();
    return result;
  }

  async getPatientAppointments(patientId: string): Promise<Appointment[]> {
    return await db
      .select()
      .from(appointments)
      .where(eq(appointments.patientId, patientId))
      .orderBy(asc(appointments.appointmentDate));
  }

  async updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment> {
    const [result] = await db
      .update(appointments)
      .set({ ...appointment, updatedAt: new Date() })
      .where(eq(appointments.id, id))
      .returning();
    return result;
  }

  async deleteAppointment(id: string): Promise<void> {
    await db
      .delete(appointments)
      .where(eq(appointments.id, id));
  }

  // Voice command operations
  async createVoiceCommand(command: InsertVoiceCommand): Promise<VoiceCommand> {
    const [result] = await db
      .insert(voiceCommands)
      .values(command)
      .returning();
    return result;
  }

  async getUserVoiceCommands(userId: string): Promise<VoiceCommand[]> {
    return await db
      .select()
      .from(voiceCommands)
      .where(eq(voiceCommands.userId, userId))
      .orderBy(desc(voiceCommands.createdAt))
      .limit(50);
  }

  // AI chat operations
  async createChatSession(session: InsertAiChatSession): Promise<AiChatSession> {
    const [result] = await db
      .insert(aiChatSessions)
      .values(session)
      .returning();
    return result;
  }

  async getChatSession(id: string): Promise<AiChatSession | undefined> {
    const [session] = await db
      .select()
      .from(aiChatSessions)
      .where(eq(aiChatSessions.id, id));
    return session;
  }

  async createChatMessage(message: InsertAiChatMessage): Promise<AiChatMessage> {
    const [result] = await db
      .insert(aiChatMessages)
      .values(message)
      .returning();
    return result;
  }

  async getSessionMessages(sessionId: string): Promise<AiChatMessage[]> {
    return await db
      .select()
      .from(aiChatMessages)
      .where(eq(aiChatMessages.sessionId, sessionId))
      .orderBy(asc(aiChatMessages.timestamp));
  }

  // Subscription operations
  async getUserSubscription(userId: string): Promise<Subscription | undefined> {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId));
    return subscription;
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [result] = await db
      .insert(subscriptions)
      .values(subscription)
      .returning();
    return result;
  }

  async updateSubscription(id: string, subscription: Partial<InsertSubscription>): Promise<Subscription> {
    const [result] = await db
      .update(subscriptions)
      .set({ ...subscription, updatedAt: new Date() })
      .where(eq(subscriptions.id, id))
      .returning();
    return result;
  }

  // Household operations
  async createHousehold(household: InsertHousehold): Promise<Household> {
    const [result] = await db
      .insert(households)
      .values(household)
      .returning();
    return result;
  }

  async getSubscriptionHouseholds(subscriptionId: string): Promise<Household[]> {
    return await db
      .select()
      .from(households)
      .where(and(
        eq(households.subscriptionId, subscriptionId),
        eq(households.isActive, true)
      ))
      .orderBy(asc(households.name));
  }

  async addHouseholdMember(member: InsertHouseholdMember): Promise<HouseholdMember> {
    const [result] = await db
      .insert(householdMembers)
      .values(member)
      .returning();
    return result;
  }

  async getHouseholdMembers(householdId: string): Promise<Array<HouseholdMember & { patient: User }>> {
    return await db
      .select()
      .from(householdMembers)
      .innerJoin(users, eq(householdMembers.patientId, users.id))
      .where(and(
        eq(householdMembers.householdId, householdId),
        eq(householdMembers.isActive, true)
      ))
      .then(results => results.map(row => ({
        ...row.household_members,
        patient: row.users
      })));
  }

  async getPatientHouseholds(patientId: string): Promise<Array<HouseholdMember & { household: Household }>> {
    return await db
      .select()
      .from(householdMembers)
      .innerJoin(households, eq(householdMembers.householdId, households.id))
      .where(and(
        eq(householdMembers.patientId, patientId),
        eq(householdMembers.isActive, true)
      ))
      .then(results => results.map(row => ({
        ...row.household_members,
        household: row.households
      })));
  }

  // Tour operations
  async createTour(tour: InsertTour): Promise<Tour> {
    const [result] = await db
      .insert(tours)
      .values(tour)
      .returning();
    return result;
  }

  async getTours(targetRole?: string): Promise<Array<Tour & { steps: TourStep[] }>> {
    let tourQuery = db
      .select()
      .from(tours)
      .where(eq(tours.isActive, true));

    if (targetRole) {
      tourQuery = db
        .select()
        .from(tours)
        .where(and(
          eq(tours.isActive, true),
          eq(tours.targetRole, targetRole)
        ));
    }

    const toursResult = await tourQuery.orderBy(asc(tours.category), asc(tours.title));
    
    const toursWithSteps = await Promise.all(
      toursResult.map(async (tour) => {
        const steps = await this.getTourSteps(tour.id);
        return { ...tour, steps };
      })
    );

    return toursWithSteps;
  }

  async getTour(id: string): Promise<(Tour & { steps: TourStep[] }) | undefined> {
    const [tour] = await db
      .select()
      .from(tours)
      .where(and(eq(tours.id, id), eq(tours.isActive, true)));
    
    if (!tour) return undefined;
    
    const steps = await this.getTourSteps(id);
    return { ...tour, steps };
  }

  async createTourStep(step: InsertTourStep): Promise<TourStep> {
    const [result] = await db
      .insert(tourSteps)
      .values(step)
      .returning();
    return result;
  }

  async getTourSteps(tourId: string): Promise<TourStep[]> {
    return await db
      .select()
      .from(tourSteps)
      .where(eq(tourSteps.tourId, tourId))
      .orderBy(asc(tourSteps.stepNumber));
  }

  async updateTourStep(id: string, step: Partial<InsertTourStep>): Promise<TourStep> {
    const [result] = await db
      .update(tourSteps)
      .set(step)
      .where(eq(tourSteps.id, id))
      .returning();
    return result;
  }

  async deleteTourStep(id: string): Promise<void> {
    await db
      .delete(tourSteps)
      .where(eq(tourSteps.id, id));
  }

  // User tour progress operations
  async getUserTourProgress(userId: string, tourId?: string): Promise<UserTourProgress[]> {
    let query = db
      .select()
      .from(userTourProgress)
      .where(eq(userTourProgress.userId, userId));

    if (tourId) {
      query = db
        .select()
        .from(userTourProgress)
        .where(and(
          eq(userTourProgress.userId, userId),
          eq(userTourProgress.tourId, tourId)
        ));
    }

    return await query.orderBy(desc(userTourProgress.lastAccessedAt));
  }

  async createTourProgress(progress: InsertUserTourProgress): Promise<UserTourProgress> {
    const [result] = await db
      .insert(userTourProgress)
      .values(progress)
      .returning();
    return result;
  }

  async updateTourProgress(id: string, progress: Partial<InsertUserTourProgress>): Promise<UserTourProgress> {
    const [result] = await db
      .update(userTourProgress)
      .set({ ...progress, updatedAt: new Date() })
      .where(eq(userTourProgress.id, id))
      .returning();
    return result;
  }

  async completeTourStep(userId: string, tourId: string, stepNumber: number): Promise<UserTourProgress> {
    // First, get or create tour progress
    const [existingProgress] = await db
      .select()
      .from(userTourProgress)
      .where(and(
        eq(userTourProgress.userId, userId),
        eq(userTourProgress.tourId, tourId)
      ));

    if (existingProgress) {
      // Update existing progress
      const completedSteps = [...(existingProgress.completedSteps || [])];
      if (!completedSteps.includes(stepNumber)) {
        completedSteps.push(stepNumber);
      }

      const [result] = await db
        .update(userTourProgress)
        .set({
          completedSteps,
          currentStepNumber: stepNumber + 1,
          lastAccessedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(userTourProgress.id, existingProgress.id))
        .returning();
      
      return result;
    } else {
      // Create new progress
      const newProgress: InsertUserTourProgress = {
        userId,
        tourId,
        status: 'in_progress',
        currentStepNumber: stepNumber + 1,
        completedSteps: [stepNumber],
        startedAt: new Date(),
        lastAccessedAt: new Date(),
      };

      const [result] = await db
        .insert(userTourProgress)
        .values(newProgress)
        .returning();
      
      return result;
    }
  }

  // TTS audio cache operations
  async getTtsAudio(textHash: string): Promise<TtsAudioCache | undefined> {
    const [result] = await db
      .select()
      .from(ttsAudioCache)
      .where(eq(ttsAudioCache.textHash, textHash));
    
    return result;
  }

  async cacheTtsAudio(cache: InsertTtsAudioCache): Promise<TtsAudioCache> {
    const [result] = await db
      .insert(ttsAudioCache)
      .values(cache)
      .returning();
    
    return result;
  }

  async updateTtsAudioLastUsed(textHash: string): Promise<void> {
    await db
      .update(ttsAudioCache)
      .set({ lastUsedAt: new Date() })
      .where(eq(ttsAudioCache.textHash, textHash));
  }
}

export const storage = new DatabaseStorage();
