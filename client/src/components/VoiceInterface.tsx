import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useVoice } from '@/hooks/useVoice';
import { useToast } from '@/hooks/use-toast';
import { Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VoiceInterfaceProps {
  onCommand?: (command: string) => void;
  className?: string;
}

export function VoiceInterface({ onCommand, className }: VoiceInterfaceProps) {
  const { voiceState, startListening, stopListening, processCommand } = useVoice();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastProcessedTranscript, setLastProcessedTranscript] = useState('');
  const [userInitiatedListening, setUserInitiatedListening] = useState(false);

  // Reset userInitiatedListening when voice recognition stops
  useEffect(() => {
    if (!voiceState.isListening && userInitiatedListening) {
      setUserInitiatedListening(false);
    }
  }, [voiceState.isListening, userInitiatedListening]);

  const handleVoiceToggle = async () => {
    if (voiceState.isListening) {
      stopListening();
      setUserInitiatedListening(false);
    } else {
      startListening();
      setUserInitiatedListening(true);
    }
  };

  const handleTranscriptReceived = async (transcript: string) => {
    if (!transcript.trim()) return;
    
    // Prevent reprocessing the same transcript
    if (transcript === lastProcessedTranscript) return;
    
    setLastProcessedTranscript(transcript);
    setIsProcessing(true);
    try {
      const result = await processCommand(transcript);
      
      if (result.confidence < 0.7) {
        toast({
          title: "Voice Command Unclear",
          description: "Please try speaking more clearly or use text input.",
          variant: "destructive",
        });
        return;
      }

      if (onCommand) {
        onCommand(transcript);
      }

      if (result.requiresConfirmation) {
        toast({
          title: "Voice Command Detected",
          description: `"${transcript}" - Please confirm this action.`,
        });
      }
    } catch (error) {
      console.error('Error processing voice command:', error);
      toast({
        title: "Voice Processing Error",
        description: "Unable to process voice command. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Process transcript only when user has actively initiated listening and transcript is new
  if (voiceState.transcript && !isProcessing && voiceState.transcript !== lastProcessedTranscript && userInitiatedListening) {
    handleTranscriptReceived(voiceState.transcript);
  }

  if (!voiceState.isSupported) {
    return (
      <div className={cn("text-center", className)}>
        <p className="text-sm text-muted-foreground">Voice commands not supported in this browser</p>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center space-x-3", className)}>
      <Button
        onClick={handleVoiceToggle}
        disabled={isProcessing}
        className={cn(
          "touch-target bg-accent hover:bg-accent/90 text-accent-foreground",
          voiceState.isListening && "voice-pulse",
          isProcessing && "opacity-50"
        )}
        data-testid="button-voice-toggle"
      >
        {voiceState.isListening ? (
          <MicOff className="h-5 w-5 mr-2" />
        ) : (
          <Mic className="h-5 w-5 mr-2" />
        )}
        <span className="text-base font-medium">
          {voiceState.isListening ? 'Listening...' : isProcessing ? 'Processing...' : 'Voice Ready'}
        </span>
      </Button>
      
      {voiceState.transcript && (
        <div className="bg-muted rounded-lg px-3 py-2 max-w-xs">
          <p className="text-sm text-foreground truncate" data-testid="text-voice-transcript">
            "{voiceState.transcript}"
          </p>
        </div>
      )}
    </div>
  );
}
