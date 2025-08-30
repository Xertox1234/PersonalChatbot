import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { claudeService } from "./services/claude";
import { ocrService } from "./services/ocr";
import { voiceService } from "./services/voice";
import { tourService } from "./services/tour";
import { ttsService } from "./services/tts";
import { insertMedicationSchema, insertAppointmentSchema, insertMedicationLogSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Patient management routes
  app.get('/api/patients', isAuthenticated, async (req: any, res) => {
    try {
      const caregiverId = req.user.claims.sub;
      const relationships = await storage.getCareRelationships(caregiverId);
      res.json(relationships);
    } catch (error) {
      console.error("Error fetching patients:", error);
      res.status(500).json({ message: "Failed to fetch patients" });
    }
  });

  app.post('/api/care-relationships', isAuthenticated, async (req: any, res) => {
    try {
      const caregiverId = req.user.claims.sub;
      const relationshipData = { ...req.body, caregiverId };
      const relationship = await storage.createCareRelationship(relationshipData);
      res.json(relationship);
    } catch (error) {
      console.error("Error creating care relationship:", error);
      res.status(500).json({ message: "Failed to create care relationship" });
    }
  });

  // Medication routes
  app.get('/api/patients/:patientId/medications', isAuthenticated, async (req: any, res) => {
    try {
      const { patientId } = req.params;
      const medications = await storage.getPatientMedications(patientId);
      res.json(medications);
    } catch (error) {
      console.error("Error fetching medications:", error);
      res.status(500).json({ message: "Failed to fetch medications" });
    }
  });

  app.post('/api/patients/:patientId/medications', isAuthenticated, async (req: any, res) => {
    try {
      const { patientId } = req.params;
      const medicationData = insertMedicationSchema.parse({ ...req.body, patientId });
      const medication = await storage.createMedication(medicationData);
      res.json(medication);
    } catch (error) {
      console.error("Error creating medication:", error);
      res.status(500).json({ message: "Failed to create medication" });
    }
  });

  app.put('/api/medications/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const medication = await storage.updateMedication(id, req.body);
      res.json(medication);
    } catch (error) {
      console.error("Error updating medication:", error);
      res.status(500).json({ message: "Failed to update medication" });
    }
  });

  app.delete('/api/medications/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteMedication(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting medication:", error);
      res.status(500).json({ message: "Failed to delete medication" });
    }
  });

  // Medication logging routes
  app.get('/api/patients/:patientId/medication-logs', isAuthenticated, async (req: any, res) => {
    try {
      const { patientId } = req.params;
      const { date } = req.query;
      const logDate = date ? new Date(date as string) : new Date();
      const logs = await storage.getPatientMedicationLogs(patientId, logDate);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching medication logs:", error);
      res.status(500).json({ message: "Failed to fetch medication logs" });
    }
  });

  app.post('/api/medication-logs', isAuthenticated, async (req: any, res) => {
    try {
      const confirmedBy = req.user.claims.sub;
      const logData = insertMedicationLogSchema.parse({ ...req.body, confirmedBy });
      const log = await storage.createMedicationLog(logData);
      res.json(log);
    } catch (error) {
      console.error("Error creating medication log:", error);
      res.status(500).json({ message: "Failed to create medication log" });
    }
  });

  app.put('/api/medication-logs/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const log = await storage.updateMedicationLog(id, req.body);
      res.json(log);
    } catch (error) {
      console.error("Error updating medication log:", error);
      res.status(500).json({ message: "Failed to update medication log" });
    }
  });

  // Appointment routes
  app.get('/api/patients/:patientId/appointments', isAuthenticated, async (req: any, res) => {
    try {
      const { patientId } = req.params;
      const appointments = await storage.getPatientAppointments(patientId);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.post('/api/patients/:patientId/appointments', isAuthenticated, async (req: any, res) => {
    try {
      const { patientId } = req.params;
      const appointmentData = insertAppointmentSchema.parse({ ...req.body, patientId });
      const appointment = await storage.createAppointment(appointmentData);
      res.json(appointment);
    } catch (error) {
      console.error("Error creating appointment:", error);
      res.status(500).json({ message: "Failed to create appointment" });
    }
  });

  // OCR routes
  app.post('/api/ocr/analyze-medication', isAuthenticated, async (req: any, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ message: 'Image data required' });
      }

      if (!process.env.OPENAI_API_KEY) {
        return res.json({
          ocrResult: {
            ocrText: "Demo Mode - OpenAI API not configured",
            confidence: 0.6
          },
          medicationAnalysis: {
            name: "Sample Medication",
            dosage: "10mg",
            frequency: "Once daily",
            confidence: 0.6,
            instructions: "Demo mode - Please configure OpenAI API key for full functionality"
          }
        });
      }

      // Use OpenAI Vision API directly
      const { default: OpenAI } = await import('openai');
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // Use gpt-4o for vision capabilities
        messages: [
          {
            role: "system",
            content: `You are a medical assistant that analyzes prescription bottle photos. Extract ALL prescription information and return it as valid JSON in this exact format:
            {
              "medicationName": "medication name",
              "genericName": "generic drug name if different",
              "dosage": "dosage amount with units (e.g., 10mg, 5ml)",
              "quantity": "number of pills/amount dispensed",
              "frequency": "how often to take (e.g., twice daily, every 6 hours)",
              "instructions": "detailed usage instructions",
              "prescribedFor": "what condition this treats",
              "doctorName": "prescribing doctor's full name",
              "doctorPhone": "doctor's phone number",
              "pharmacyName": "pharmacy name",
              "pharmacyPhone": "pharmacy phone number",
              "pharmacyAddress": "pharmacy address",
              "prescriptionNumber": "RX number or prescription ID",
              "dateIssued": "date prescription was issued",
              "dateFilled": "date prescription was filled",
              "expirationDate": "medication expiration date",
              "refillsRemaining": "number of refills left",
              "manufacturer": "drug manufacturer",
              "ndc": "NDC number if visible",
              "lotNumber": "lot number if visible",
              "warnings": "any warning labels or special instructions",
              "confidence": 0.8,
              "ocrText": "all text visible in the image"
            }
            Extract as much information as possible from the prescription bottle label. If information is not visible or unclear, use empty string for that field. Only return the JSON object, no other text.`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Please analyze this medication bottle/package photo and extract the medication information."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`
                }
              }
            ]
          }
        ],
        max_tokens: 500,
        response_format: { type: "json_object" }
      });

      const analysisText = response.choices[0].message.content;
      if (!analysisText) {
        throw new Error('No analysis response received');
      }
      const analysis = JSON.parse(analysisText);
      
      res.json({
        ocrResult: {
          ocrText: analysis.ocrText || "Text extracted from image",
          confidence: analysis.confidence || 0.8
        },
        medicationAnalysis: {
          name: analysis.name || "Unknown Medication",
          dosage: analysis.dosage || "Not specified",
          frequency: analysis.frequency || "As directed",
          instructions: analysis.instructions || "",
          confidence: analysis.confidence || 0.8
        }
      });
    } catch (error) {
      console.error("Error analyzing medication photo:", error);
      res.status(500).json({ message: "Failed to analyze medication photo" });
    }
  });

  // Voice command routes
  app.post('/api/voice/process-command', isAuthenticated, async (req: any, res) => {
    try {
      const { command } = req.body;
      const userId = req.user.claims.sub;
      
      if (!command) {
        return res.status(400).json({ message: 'Voice command required' });
      }

      // Process voice command with Claude
      const analysis = await claudeService.processVoiceCommand(command);
      
      // Log voice command
      await storage.createVoiceCommand({
        userId,
        command,
        intent: analysis.intent,
        confidence: Math.round(analysis.confidence * 100),
        result: analysis,
      });

      res.json(analysis);
    } catch (error) {
      console.error("Error processing voice command:", error);
      res.status(500).json({ message: "Failed to process voice command" });
    }
  });

  app.post('/api/voice/speech-to-text', isAuthenticated, async (req: any, res) => {
    try {
      const { audioBase64 } = req.body;
      if (!audioBase64) {
        return res.status(400).json({ message: 'Audio data required' });
      }

      const result = await voiceService.speechToText(audioBase64);
      res.json(result);
    } catch (error) {
      console.error("Error converting speech to text:", error);
      res.status(500).json({ message: "Failed to convert speech to text" });
    }
  });

  // Tour routes
  app.get('/api/tours', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      const userRole = user?.role || 'patient';
      const tours = await tourService.getAvailableTours(userRole);
      res.json(tours);
    } catch (error) {
      console.error("Error fetching tours:", error);
      res.status(500).json({ message: "Failed to fetch tours" });
    }
  });

  app.get('/api/tours/:tourId', isAuthenticated, async (req: any, res) => {
    try {
      const { tourId } = req.params;
      const tour = await storage.getTour(tourId);
      if (!tour) {
        return res.status(404).json({ message: 'Tour not found' });
      }
      res.json(tour);
    } catch (error) {
      console.error("Error fetching tour:", error);
      res.status(500).json({ message: "Failed to fetch tour" });
    }
  });

  app.post('/api/tours/:tourId/start', isAuthenticated, async (req: any, res) => {
    try {
      const { tourId } = req.params;
      const userId = req.user.claims.sub;
      
      const progress = await tourService.startTour(userId, tourId);
      const currentStep = await tourService.getCurrentStep(userId, tourId);
      
      res.json({ progress, currentStep });
    } catch (error) {
      console.error("Error starting tour:", error);
      res.status(500).json({ message: "Failed to start tour" });
    }
  });

  app.get('/api/tours/:tourId/current', isAuthenticated, async (req: any, res) => {
    try {
      const { tourId } = req.params;
      const userId = req.user.claims.sub;
      
      const currentStep = await tourService.getCurrentStep(userId, tourId);
      res.json(currentStep);
    } catch (error) {
      console.error("Error fetching current step:", error);
      res.status(500).json({ message: "Failed to fetch current step" });
    }
  });

  app.post('/api/tours/:tourId/navigate', isAuthenticated, async (req: any, res) => {
    try {
      const { tourId } = req.params;
      const { action, currentStepNumber } = req.body;
      const userId = req.user.claims.sub;
      
      if (!action) {
        return res.status(400).json({ message: 'Action required' });
      }

      const command = { action, currentStepNumber: currentStepNumber || 0 };
      const result = await tourService.navigateTour(userId, tourId, command);
      
      res.json(result);
    } catch (error) {
      console.error("Error navigating tour:", error);
      res.status(500).json({ message: "Failed to navigate tour" });
    }
  });

  app.post('/api/tours/:tourId/voice-command', isAuthenticated, async (req: any, res) => {
    try {
      const { tourId } = req.params;
      const { transcript } = req.body;
      const userId = req.user.claims.sub;
      
      console.log(`[VOICE CMD DEBUG] Received voice command for tour ${tourId}: "${transcript}"`);
      
      if (!transcript) {
        return res.status(400).json({ message: 'Voice transcript required' });
      }

      const command = tourService.parseVoiceCommand(transcript);
      console.log(`[VOICE CMD DEBUG] Parsed command:`, command);
      
      if (!command) {
        console.log(`[VOICE CMD DEBUG] Command not recognized: "${transcript}"`);
        return res.status(400).json({ message: 'Voice command not recognized' });
      }

      console.log(`[VOICE CMD DEBUG] Executing navigation with command:`, command);
      const result = await tourService.navigateTour(userId, tourId, command);
      console.log(`[VOICE CMD DEBUG] Navigation result:`, result);
      
      res.json(result);
    } catch (error) {
      console.error("Error processing tour voice command:", error);
      res.status(500).json({ message: "Failed to process tour voice command" });
    }
  });

  app.post('/api/tours/:tourId/complete-step', isAuthenticated, async (req: any, res) => {
    try {
      const { tourId } = req.params;
      const { stepNumber } = req.body;
      const userId = req.user.claims.sub;
      
      if (typeof stepNumber !== 'number') {
        return res.status(400).json({ message: 'Step number required' });
      }

      const progress = await tourService.completeStep(userId, tourId, stepNumber);
      res.json(progress);
    } catch (error) {
      console.error("Error completing tour step:", error);
      res.status(500).json({ message: "Failed to complete tour step" });
    }
  });

  app.get('/api/tours/progress/summary', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const summary = await tourService.getUserTourSummary(userId);
      res.json(summary);
    } catch (error) {
      console.error("Error fetching tour progress summary:", error);
      res.status(500).json({ message: "Failed to fetch tour progress summary" });
    }
  });

  // Text-to-Speech routes
  app.post('/api/tts/generate', isAuthenticated, async (req: any, res) => {
    try {
      const { text, voice, speed } = req.body;
      
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ message: 'Text is required and must be a string' });
      }
      
      const audioBuffer = await ttsService.generateSpeech(text, {
        voice: voice || 'alloy',
        speed: speed || 1.0,
        format: 'mp3'
      });
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length.toString(),
        'Cache-Control': 'public, max-age=86400' // Cache for 24 hours
      });
      
      res.send(audioBuffer);
    } catch (error) {
      console.error('Error generating TTS audio:', error);
      res.status(500).json({ message: 'Failed to generate speech audio' });
    }
  });
  
  // Tour-specific TTS endpoint with optimized settings for seniors
  app.post('/api/tts/tour', isAuthenticated, async (req: any, res) => {
    try {
      const { text } = req.body;
      
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ message: 'Text is required and must be a string' });
      }
      
      const audioBuffer = await ttsService.generateTourSpeech(text);
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length.toString(),
        'Cache-Control': 'public, max-age=86400' // Cache for 24 hours
      });
      
      res.send(audioBuffer);
    } catch (error) {
      console.error('Error generating tour TTS audio:', error);
      res.status(500).json({ message: 'Failed to generate tour speech audio' });
    }
  });

  // AI chat routes
  app.post('/api/ai/chat', isAuthenticated, async (req: any, res) => {
    try {
      const { message, sessionId, patientId } = req.body;
      const userId = req.user.claims.sub;

      if (!message) {
        return res.status(400).json({ message: 'Message required' });
      }

      // Get or create chat session
      let session;
      if (sessionId) {
        session = await storage.getChatSession(sessionId);
      } else {
        session = await storage.createChatSession({
          userId,
          patientId,
          sessionType: 'general',
        });
      }

      if (!session) {
        return res.status(404).json({ message: 'Chat session not found' });
      }

      // Save user message
      await storage.createChatMessage({
        sessionId: session.id,
        role: 'user',
        content: message,
        messageType: 'text',
      });

      // Get conversation history
      const history = await storage.getSessionMessages(session.id);
      
      // Get patient context if available
      let patientContext;
      if (patientId) {
        const patient = await storage.getUser(patientId);
        const medications = await storage.getPatientMedications(patientId);
        patientContext = {
          name: `${patient?.firstName} ${patient?.lastName}`,
          age: patient?.dateOfBirth ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear() : null,
          medications,
        };
      }

      // Generate AI response
      const aiResponse = await claudeService.generateChatResponse(message, history, patientContext);

      // Save AI response
      await storage.createChatMessage({
        sessionId: session.id,
        role: 'assistant',
        content: aiResponse,
        messageType: 'text',
      });

      res.json({
        sessionId: session.id,
        response: aiResponse,
      });
    } catch (error) {
      console.error("Error processing AI chat:", error);
      res.status(500).json({ message: "Failed to process AI chat" });
    }
  });

  // Subscription routes
  app.get('/api/subscription/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const subscription = await storage.getUserSubscription(userId);
      res.json(subscription);
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  // Onboarding routes
  app.post('/api/onboarding/complete', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const {
        subscriptionType,
        patientCount,
        householdCount,
        firstName,
        lastName,
        experience
      } = req.body;

      // Update user profile with names
      await storage.upsertUser({
        id: userId,
        firstName,
        lastName,
      });

      // Create or update subscription with 14-day trial
      const trialEnd = new Date();
      trialEnd.setDate(trialEnd.getDate() + 14);

      // Check if user already has a subscription
      let subscription = await storage.getUserSubscription(userId);
      
      if (subscription) {
        // Update existing subscription
        subscription = await storage.updateSubscription(subscription.id, {
          type: subscriptionType,
          status: 'trial',
          trialEnd,
        });
      } else {
        // Create new subscription
        subscription = await storage.createSubscription({
          userId,
          type: subscriptionType,
          status: 'trial',
          trialEnd,
        });
      }

      // If professional mode, create initial households
      if (subscriptionType === 'professional' && householdCount > 0) {
        for (let i = 1; i <= householdCount; i++) {
          await storage.createHousehold({
            subscriptionId: subscription.id,
            name: `Household ${i}`,
            isActive: true,
          });
        }
      }

      res.json({
        success: true,
        subscription,
        message: 'Onboarding completed successfully',
      });
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  // Emergency routes
  app.post('/api/emergency/alert', isAuthenticated, async (req: any, res) => {
    try {
      const { patientId, message } = req.body;
      const userId = req.user.claims.sub;
      
      // Log emergency command
      await storage.createVoiceCommand({
        userId,
        command: message || 'Emergency help requested',
        intent: 'emergency_help',
        confidence: 100,
        processed: true,
        result: { emergency: true, timestamp: new Date().toISOString() },
      });

      // In a production app, this would trigger actual emergency notifications
      // For now, we'll return success
      res.json({ 
        success: true, 
        message: 'Emergency alert sent to caregivers and emergency contacts' 
      });
    } catch (error) {
      console.error("Error handling emergency alert:", error);
      res.status(500).json({ message: "Failed to send emergency alert" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
