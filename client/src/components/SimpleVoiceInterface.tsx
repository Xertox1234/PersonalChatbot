import { useState, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useVoice } from '@/hooks/useVoice';

interface SimpleVoiceInterfaceProps {
  onCommand?: (command: string) => void;
  onStart?: () => void;
  onStop?: () => void;
  className?: string;
  disabled?: boolean;
}

export function SimpleVoiceInterface({ 
  onCommand, 
  onStart, 
  onStop, 
  className,
  disabled = false
}: SimpleVoiceInterfaceProps) {
  const { voiceState, startListening, stopListening } = useVoice();
  const [lastProcessedTranscript, setLastProcessedTranscript] = useState('');
  const [userInitiated, setUserInitiated] = useState(false);

  // Handle voice toggle
  const handleToggle = () => {
    if (disabled) return;
    
    if (voiceState.isListening) {
      stopListening();
      setUserInitiated(false);
      onStop?.();
    } else {
      startListening();
      setUserInitiated(true);
      onStart?.();
    }
  };

  // Process new transcripts
  useEffect(() => {
    if (
      voiceState.transcript && 
      voiceState.transcript !== lastProcessedTranscript &&
      userInitiated &&
      !voiceState.isListening &&
      onCommand
    ) {
      setLastProcessedTranscript(voiceState.transcript);
      onCommand(voiceState.transcript);
    }
  }, [voiceState.transcript, voiceState.isListening, lastProcessedTranscript, userInitiated, onCommand]);

  // Reset user initiated flag when recognition stops
  useEffect(() => {
    if (!voiceState.isListening && userInitiated) {
      setUserInitiated(false);
    }
  }, [voiceState.isListening, userInitiated]);

  if (!voiceState.isSupported) {
    return (
      <div className={cn("text-center text-muted-foreground", className)}>
        <p className="text-sm">Voice commands not supported in this browser</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <Button
        onClick={handleToggle}
        disabled={disabled}
        variant={voiceState.isListening ? "default" : "outline"}
        size="lg"
        className={cn(
          "w-16 h-16 rounded-full transition-all duration-200",
          voiceState.isListening && "bg-red-500 hover:bg-red-600 animate-pulse",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        data-testid="button-voice-toggle"
      >
        {voiceState.isListening ? (
          <MicOff className="h-8 w-8" />
        ) : (
          <Mic className="h-8 w-8" />
        )}
      </Button>
      
      <span className="text-sm text-center text-muted-foreground">
        {voiceState.isListening ? "Listening..." : "Tap to speak"}
      </span>
      
      {voiceState.transcript && (
        <div className="bg-muted rounded-lg px-3 py-2 max-w-xs">
          <p className="text-sm text-foreground text-center" data-testid="text-voice-transcript">
            "{voiceState.transcript}"
          </p>
        </div>
      )}
    </div>
  );
}