import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Tour, TourStep, UserTourProgress } from "@shared/schema";

export interface VoiceFeedbackState {
  isListening: boolean;
  isProcessing: boolean;
  isRecognized: boolean;
  command?: string;
  transcript?: string;
  error?: string;
}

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

export function useTours() {
  const queryClient = useQueryClient();

  const toursQuery = useQuery({
    queryKey: ['/api/tours'],
  });

  return {
    tours: Array.isArray(toursQuery.data) ? toursQuery.data as TourWithSteps[] : [],
    isLoading: toursQuery.isLoading,
    error: toursQuery.error,
  };
}

export function useTour(tourId: string) {
  const queryClient = useQueryClient();
  
  const [voiceFeedback, setVoiceFeedback] = useState<VoiceFeedbackState>({
    isListening: false,
    isProcessing: false,
    isRecognized: false,
  });

  const tourQuery = useQuery({
    queryKey: ['/api/tours', tourId],
    enabled: !!tourId,
  });

  const currentStepQuery = useQuery({
    queryKey: ['/api/tours', tourId, 'current'],
    enabled: !!tourId,
  });

  const startTourMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/tours/${tourId}/start`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tours', tourId] });
      queryClient.invalidateQueries({ queryKey: ['/api/tours', tourId, 'current'] });
    },
  });

  const navigateMutation = useMutation({
    mutationFn: async (command: TourNavigationCommand) => {
      const response = await apiRequest('POST', `/api/tours/${tourId}/navigate`, command);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tours', tourId, 'current'] });
    },
  });

  const voiceCommandMutation = useMutation({
    mutationFn: async (transcript: string) => {
      setVoiceFeedback({
        isListening: false,
        isProcessing: true,
        isRecognized: false,
        transcript
      });
      
      const response = await apiRequest('POST', `/api/tours/${tourId}/voice-command`, { transcript });
      const result = await response.json();
      
      // Update feedback based on result
      if (result.recognized) {
        setVoiceFeedback({
          isListening: false,
          isProcessing: false,
          isRecognized: true,
          command: result.command,
          transcript: result.transcript
        });
        
        // Clear success feedback after 2 seconds
        setTimeout(() => {
          setVoiceFeedback({
            isListening: false,
            isProcessing: false,
            isRecognized: false,
          });
        }, 2000);
      } else {
        setVoiceFeedback({
          isListening: false,
          isProcessing: false,
          isRecognized: false,
          error: 'Command not recognized',
          transcript
        });
        
        // Clear error after 3 seconds
        setTimeout(() => {
          setVoiceFeedback({
            isListening: false,
            isProcessing: false,
            isRecognized: false,
          });
        }, 3000);
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tours', tourId, 'current'] });
    },
  });

  const completeStepMutation = useMutation({
    mutationFn: async (stepNumber: number) => {
      const response = await apiRequest('POST', `/api/tours/${tourId}/complete-step`, { stepNumber });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tours', tourId, 'current'] });
    },
  });

  const startListening = () => {
    setVoiceFeedback({
      isListening: true,
      isProcessing: false,
      isRecognized: false,
    });
  };
  
  const stopListening = () => {
    setVoiceFeedback(prev => ({
      ...prev,
      isListening: false,
    }));
  };

  const processVoiceCommand = async (transcript: string) => {
    try {
      await voiceCommandMutation.mutateAsync(transcript);
    } catch (error) {
      console.error('Failed to process voice command:', error);
      setVoiceFeedback({
        isListening: false,
        isProcessing: false,
        isRecognized: false,
        error: 'Failed to process command',
        transcript
      });
      
      // Clear error after 3 seconds
      setTimeout(() => {
        setVoiceFeedback({
          isListening: false,
          isProcessing: false,
          isRecognized: false,
        });
      }, 3000);
      
      throw error;
    }
  };

  return {
    tour: tourQuery.data as TourWithSteps | undefined,
    currentStep: currentStepQuery.data as TourStepResult | undefined,
    isLoading: tourQuery.isLoading || currentStepQuery.isLoading,
    isStarting: startTourMutation.isPending,
    isNavigating: navigateMutation.isPending,
    isProcessingVoice: voiceCommandMutation.isPending,
    voiceFeedback,
    startTour: startTourMutation.mutate,
    navigate: navigateMutation.mutate,
    processVoiceCommand,
    completeStep: completeStepMutation.mutate,
    startListening,
    stopListening,
  };
}

export function useTourProgress() {
  const progressQuery = useQuery({
    queryKey: ['/api/tours/progress/summary'],
  });

  return {
    summary: progressQuery.data as {
      completed: number;
      inProgress: number;
      available: number;
      recentProgress: UserTourProgress[];
    } | undefined,
    isLoading: progressQuery.isLoading,
    error: progressQuery.error,
  };
}