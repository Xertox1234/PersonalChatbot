import { storage } from '../storage';
import { voiceService } from './voice';
import type { Tour, TourStep, UserTourProgress, InsertUserTourProgress } from '@shared/schema';

export interface TourWithSteps extends Tour {
  steps: TourStep[];
}

export interface TourStepResult {
  step: TourStep;
  spokenAudio?: string;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface TourNavigationCommand {
  action: 'next' | 'previous' | 'repeat' | 'pause' | 'resume' | 'exit';
  currentStepNumber: number;
}

export class TourService {
  // Get available tours for a user's role
  async getAvailableTours(userRole: string): Promise<TourWithSteps[]> {
    return await storage.getTours(userRole === 'all' ? undefined : userRole);
  }

  // Start a tour for a user
  async startTour(userId: string, tourId: string): Promise<UserTourProgress> {
    // Check if user already has progress for this tour
    const existingProgress = await storage.getUserTourProgress(userId, tourId);
    
    if (existingProgress.length > 0) {
      const progress = existingProgress[0];
      // Reset to beginning if completed, otherwise resume
      if (progress.status === 'completed') {
        return await storage.updateTourProgress(progress.id, {
          status: 'in_progress',
          currentStepNumber: 0,
          startedAt: new Date(),
          lastAccessedAt: new Date(),
        });
      } else {
        return await storage.updateTourProgress(progress.id, {
          status: 'in_progress',
          lastAccessedAt: new Date(),
        });
      }
    } else {
      // Create new progress
      const newProgress: InsertUserTourProgress = {
        userId,
        tourId,
        status: 'in_progress',
        currentStepNumber: 0,
        startedAt: new Date(),
        lastAccessedAt: new Date(),
      };
      return await storage.createTourProgress(newProgress);
    }
  }

  // Get the current step for a user's tour
  async getCurrentStep(userId: string, tourId: string): Promise<TourStepResult | null> {
    const progress = await storage.getUserTourProgress(userId, tourId);
    if (progress.length === 0) return null;

    const userProgress = progress[0];
    const tour = await storage.getTour(tourId);
    if (!tour || tour.steps.length === 0) return null;

    const currentStepNumber = userProgress.currentStepNumber ?? 0;
    const currentStep = tour.steps.find(step => step.stepNumber === currentStepNumber);
    if (!currentStep) return null;

    // Note: Spoken audio is now handled by the frontend using OpenAI TTS
    // The backend no longer generates TTS audio directly
    let spokenAudio: string | undefined;

    return {
      step: currentStep,
      spokenAudio,
      hasNext: currentStepNumber < tour.steps.length - 1,
      hasPrevious: currentStepNumber > 0,
    };
  }

  // Navigate tour based on voice command or button action
  async navigateTour(
    userId: string,
    tourId: string,
    command: TourNavigationCommand
  ): Promise<TourStepResult | null> {
    const progress = await storage.getUserTourProgress(userId, tourId);
    if (progress.length === 0) return null;

    const userProgress = progress[0];
    const tour = await storage.getTour(tourId);
    if (!tour) return null;

    const currentStepNumber = userProgress.currentStepNumber ?? 0;
    let newStepNumber = currentStepNumber;

    switch (command.action) {
      case 'next':
        if (currentStepNumber < tour.steps.length - 1) {
          newStepNumber = currentStepNumber + 1;
          // Mark current step as completed
          await storage.completeTourStep(userId, tourId, currentStepNumber);
        }
        break;
      
      case 'previous':
        if (currentStepNumber > 0) {
          newStepNumber = currentStepNumber - 1;
        }
        break;
      
      case 'repeat':
        // Stay on current step, just return it again
        break;
      
      case 'pause':
        await storage.updateTourProgress(userProgress.id, {
          status: 'in_progress', // Keep as in_progress but user can resume
          lastAccessedAt: new Date(),
        });
        return null; // No step to return for pause
      
      case 'exit':
        await storage.updateTourProgress(userProgress.id, {
          status: 'skipped',
          lastAccessedAt: new Date(),
        });
        return null; // No step to return for exit

      default:
        return null;
    }

    // Update progress if step number changed
    if (newStepNumber !== currentStepNumber) {
      await storage.updateTourProgress(userProgress.id, {
        currentStepNumber: newStepNumber,
        lastAccessedAt: new Date(),
      });
    }

    // Check if tour is completed
    if (newStepNumber >= tour.steps.length - 1) {
      const allSteps = tour.steps.map(step => step.stepNumber);
      const completedSteps = [...(userProgress.completedSteps || []), newStepNumber];
      
      if (allSteps.every(stepNum => completedSteps.includes(stepNum))) {
        await storage.updateTourProgress(userProgress.id, {
          status: 'completed',
          completedAt: new Date(),
          lastAccessedAt: new Date(),
        });
      }
    }

    // Return the new current step
    return await this.getCurrentStep(userId, tourId);
  }

  // Complete a specific step (for interactive steps that require user action)
  async completeStep(userId: string, tourId: string, stepNumber: number): Promise<UserTourProgress> {
    return await storage.completeTourStep(userId, tourId, stepNumber);
  }

  // Get tour progress summary for a user
  async getUserTourSummary(userId: string): Promise<{
    completed: number;
    inProgress: number;
    available: number;
    recentProgress: UserTourProgress[];
  }> {
    const allProgress = await storage.getUserTourProgress(userId);
    const completedCount = allProgress.filter(p => p.status === 'completed').length;
    const inProgressCount = allProgress.filter(p => p.status === 'in_progress').length;
    
    // Get total available tours (this would need user role)
    // For now, we'll just return the counts we have
    const availableCount = allProgress.length; // This is a simplification

    return {
      completed: completedCount,
      inProgress: inProgressCount,
      available: availableCount,
      recentProgress: allProgress.slice(0, 5), // Last 5 accessed tours
    };
  }

  // Parse voice commands for tour navigation
  parseVoiceCommand(transcript: string): TourNavigationCommand | null {
    const lowerTranscript = transcript.toLowerCase().trim();
    console.log(`[TOUR DEBUG] Parsing voice command: "${transcript}" -> "${lowerTranscript}"`);
    
    // Common navigation phrases
    const navigationPatterns = {
      next: [
        'next', 'continue', 'next step', 'go forward', 'proceed',
        'move on', 'keep going', 'forward'
      ],
      previous: [
        'previous', 'back', 'go back', 'previous step', 'backwards',
        'last step', 'step back'
      ],
      repeat: [
        'repeat', 'say again', 'repeat that', 'one more time',
        'again', 'repeat step', 'say that again'
      ],
      pause: [
        'pause', 'stop', 'wait', 'hold on', 'pause tour'
      ],
      exit: [
        'exit', 'quit', 'stop tour', 'end tour', 'cancel',
        'I want to stop', 'finish', 'done'
      ]
    };

    for (const [action, patterns] of Object.entries(navigationPatterns)) {
      for (const pattern of patterns) {
        if (lowerTranscript.includes(pattern)) {
          console.log(`[TOUR DEBUG] Matched pattern "${pattern}" for action "${action}"`);
          return {
            action: action as TourNavigationCommand['action'],
            currentStepNumber: 0, // This will be updated by the caller
          };
        }
      }
    }

    console.log(`[TOUR DEBUG] No pattern matched for transcript: "${lowerTranscript}"`);
    return null;
  }

  // Create a new tour (for admin/system use)
  async createTour(tourData: {
    name: string;
    title: string;
    description?: string;
    category: string;
    targetRole?: string;
    estimatedDuration?: number;
    difficulty?: string;
    steps: Array<{
      stepNumber: number;
      title: string;
      spokenText: string;
      targetSelector?: string;
      highlightType?: string;
      position?: string;
      waitForInteraction?: boolean;
      requiredAction?: string;
      voiceCommands?: string[];
      pauseDuration?: number;
    }>;
  }): Promise<TourWithSteps> {
    // Create the tour
    const tour = await storage.createTour({
      name: tourData.name,
      title: tourData.title,
      description: tourData.description,
      category: tourData.category,
      targetRole: tourData.targetRole || 'patient',
      estimatedDuration: tourData.estimatedDuration || 300,
      difficulty: tourData.difficulty || 'beginner',
    });

    // Create the steps
    const steps = await Promise.all(
      tourData.steps.map(stepData =>
        storage.createTourStep({
          tourId: tour.id,
          stepNumber: stepData.stepNumber,
          title: stepData.title,
          spokenText: stepData.spokenText,
          targetSelector: stepData.targetSelector,
          highlightType: stepData.highlightType || 'outline',
          position: stepData.position || 'auto',
          waitForInteraction: stepData.waitForInteraction || false,
          requiredAction: stepData.requiredAction,
          voiceCommands: stepData.voiceCommands || [],
          pauseDuration: stepData.pauseDuration || 3000,
        })
      )
    );

    return { ...tour, steps };
  }
}

export const tourService = new TourService();