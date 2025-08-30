import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTour, type TourNavigationCommand } from '@/hooks/useTours';
import { useToast } from '@/hooks/use-toast';
import { useTTSWithFallback } from '@/hooks/useTTS';
import { FloatingVoiceIndicator, DetailedVoiceFeedback } from '@/components/VoiceFeedback';
import { VoiceInterface } from './VoiceInterface';
import { 
  Play, 
  Pause, 
  Square, 
  SkipForward, 
  SkipBack, 
  RotateCcw, 
  Volume2,
  VolumeX,
  HelpCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TourManagerProps {
  tourId: string;
  isOpen: boolean;
  onClose: () => void;
  autoStart?: boolean;
}

export function TourManager({ tourId, isOpen, onClose, autoStart = false }: TourManagerProps) {
  const { toast } = useToast();
  const {
    tour,
    currentStep,
    isLoading,
    isStarting,
    isNavigating,
    isProcessingVoice,
    voiceFeedback,
    startTour,
    navigate,
    processVoiceCommand,
    completeStep,
    startListening,
    stopListening,
  } = useTour(tourId);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeechEnabled, setIsSpeechEnabled] = useState(true);
  const { speakTourText, isGenerating } = useTTSWithFallback();

  // Auto-start tour if requested
  useEffect(() => {
    if (autoStart && tour && !currentStep && !isStarting) {
      startTour();
    }
  }, [autoStart, tour, currentStep, isStarting, startTour]);

  // Speak current step when it changes
  useEffect(() => {
    if (currentStep && isPlaying && isSpeechEnabled) {
      speakCurrentStep();
    }
  }, [currentStep, isPlaying, isSpeechEnabled]);

  const speakCurrentStep = async () => {
    if (!currentStep || !isSpeechEnabled) return;

    try {
      await speakTourText(currentStep.step.spokenText);
    } catch (error) {
      console.error('Failed to speak step text:', error);
      toast({
        title: 'Speech Error',
        description: 'Unable to play audio for this step.',
        variant: 'destructive'
      });
    }
  };

  const speakText = async (text: string) => {
    if (!isSpeechEnabled) return;

    try {
      await speakTourText(text);
    } catch (error) {
      console.error('Failed to speak text:', error);
    }
  };

  const stopSpeech = () => {
    // Stop OpenAI TTS (handled by the TTS hook)
    // For browser fallback, stop speech synthesis
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
    } else {
      if (!currentStep) {
        startTour();
      }
      setIsPlaying(true);
    }
  };

  const handleNavigation = (action: TourNavigationCommand['action']) => {
    const command: TourNavigationCommand = {
      action,
      currentStepNumber: currentStep?.step.stepNumber || 0,
    };

    navigate(command);

    if (action === 'exit') {
      setIsPlaying(false);
      stopSpeech();
      onClose();
    }
  };

  const handleVoiceCommand = (command: string) => {
    if (!isPlaying) return;

    processVoiceCommand(command);
  };

  // Handle voice interface lifecycle
  const handleVoiceStart = () => {
    startListening();
  };

  const handleVoiceStop = () => {
    stopListening();
  };

  const toggleSpeech = () => {
    setIsSpeechEnabled(!isSpeechEnabled);
    if (!isSpeechEnabled && isPlaying && currentStep) {
      speakText(currentStep.step.spokenText);
    } else {
      stopSpeech();
    }
  };

  if (!isOpen) return null;

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              <span className="text-base text-foreground">Loading tour...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="p-6">
            <div className="text-center">
              <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">Tour Not Found</h3>
              <p className="text-base text-muted-foreground mb-4">
                The requested tour could not be loaded.
              </p>
              <Button onClick={onClose} className="touch-target">
                Close
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-foreground">
                {tour.title}
              </CardTitle>
              <CardDescription className="text-base text-muted-foreground mt-1">
                {tour.description}
              </CardDescription>
            </div>
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
              data-testid="button-close-tour"
            >
              <Square className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Current Step Display */}
          {currentStep && (
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="text-lg font-medium text-foreground mb-2">
                Step {currentStep.step.stepNumber + 1}: {currentStep.step.title}
              </h4>
              <p className="text-base text-foreground leading-relaxed">
                {currentStep.step.spokenText}
              </p>
              
              {/* Progress indicator */}
              <div className="mt-4 flex items-center space-x-2">
                <div className="flex-1 bg-border rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${((currentStep.step.stepNumber + 1) / tour.steps.length) * 100}%` 
                    }}
                  />
                </div>
                <span className="text-sm text-muted-foreground whitespace-nowrap">
                  {currentStep.step.stepNumber + 1} of {tour.steps.length}
                </span>
              </div>
            </div>
          )}

          {/* Tour Controls */}
          <div className="flex flex-wrap gap-3 justify-center">
            <Button
              onClick={handlePlayPause}
              disabled={isStarting || isNavigating}
              className={cn(
                "touch-target px-6",
                isPlaying ? "bg-orange-600 hover:bg-orange-700" : "bg-green-600 hover:bg-green-700"
              )}
              data-testid="button-tour-play-pause"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Pause Tour
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  {currentStep ? 'Resume Tour' : 'Start Tour'}
                </>
              )}
            </Button>

            {currentStep && isPlaying && (
              <>
                <Button
                  onClick={() => handleNavigation('previous')}
                  disabled={!currentStep.hasPrevious || isNavigating}
                  variant="outline"
                  className="touch-target"
                  data-testid="button-tour-previous"
                >
                  <SkipBack className="h-4 w-4 mr-2" />
                  Previous
                </Button>

                <Button
                  onClick={() => handleNavigation('repeat')}
                  disabled={isNavigating}
                  variant="outline"
                  className="touch-target"
                  data-testid="button-tour-repeat"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Repeat
                </Button>

                <Button
                  onClick={() => handleNavigation('next')}
                  disabled={!currentStep.hasNext || isNavigating}
                  variant="outline"
                  className="touch-target"
                  data-testid="button-tour-next"
                >
                  <SkipForward className="h-4 w-4 mr-2" />
                  Next
                </Button>
              </>
            )}

            <Button
              onClick={toggleSpeech}
              variant="outline"
              className="touch-target"
              data-testid="button-tour-toggle-speech"
            >
              {isSpeechEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 mr-2" />
                  Voice On
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 mr-2" />
                  Voice Off
                </>
              )}
            </Button>
          </div>

          {/* Voice Interface */}
          {isPlaying && (
            <div className="border-t pt-4">
              <h5 className="text-base font-medium text-foreground mb-3">
                Voice Commands
              </h5>
              <p className="text-sm text-muted-foreground mb-3">
                Say "next", "previous", "repeat", or "exit" to control the tour.
              </p>
              <DetailedVoiceFeedback 
                feedback={voiceFeedback}
                onCommand={handleVoiceCommand}
                onStart={handleVoiceStart}
                onStop={handleVoiceStop}
                className="justify-center"
              />
            </div>
          )}
          
          {/* Floating voice indicator for quick access */}
          {isPlaying && (
            <FloatingVoiceIndicator 
              feedback={voiceFeedback}
              onStart={handleVoiceStart}
              onStop={handleVoiceStop}
            />
          )}

          {/* Exit Button */}
          <div className="flex justify-center border-t pt-4">
            <Button
              onClick={() => handleNavigation('exit')}
              variant="destructive"
              className="touch-target"
              data-testid="button-tour-exit"
            >
              Exit Tour
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}