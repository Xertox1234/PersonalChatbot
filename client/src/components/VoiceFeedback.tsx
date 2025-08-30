import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Mic, MicOff, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVoice } from '@/hooks/useVoice';

export interface VoiceFeedbackState {
  isListening: boolean;
  isProcessing: boolean;
  isRecognized: boolean;
  command?: string;
  transcript?: string;
  error?: string;
}

interface VoiceFeedbackProps {
  state: VoiceFeedbackState;
  className?: string;
}

export function VoiceFeedback({ state, className }: VoiceFeedbackProps) {
  const [animationKey, setAnimationKey] = useState(0);

  // Reset animation when state changes
  useEffect(() => {
    setAnimationKey(prev => prev + 1);
  }, [state.isListening, state.isProcessing, state.isRecognized]);

  const getStatusIcon = () => {
    if (state.error) {
      return <XCircle className="w-8 h-8 text-red-500" />;
    }
    
    if (state.isRecognized) {
      return <CheckCircle className="w-8 h-8 text-green-500" />;
    }
    
    if (state.isProcessing) {
      return <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />;
    }
    
    if (state.isListening) {
      return <Mic className="w-8 h-8 text-blue-500" />;
    }
    
    return <MicOff className="w-6 h-6 text-gray-400" />;
  };

  const getStatusText = () => {
    if (state.error) {
      return state.error;
    }
    
    if (state.isRecognized && state.command) {
      return `Command: "${state.command}"`;
    }
    
    if (state.isProcessing) {
      return 'Processing...';
    }
    
    if (state.isListening) {
      return 'Listening...';
    }
    
    return 'Voice commands ready';
  };

  const getBackgroundClass = () => {
    if (state.error) {
      return 'bg-red-50 border-red-200';
    }
    
    if (state.isRecognized) {
      return 'bg-green-50 border-green-200';
    }
    
    if (state.isProcessing) {
      return 'bg-blue-50 border-blue-200';
    }
    
    if (state.isListening) {
      return 'bg-blue-50 border-blue-200';
    }
    
    return 'bg-gray-50 border-gray-200';
  };

  return (
    <div 
      className={cn(
        'flex items-center gap-3 p-4 rounded-lg border-2 transition-all duration-300',
        getBackgroundClass(),
        className
      )}
      key={animationKey}
    >
      {/* Icon with pulse animation when listening */}
      <div className="relative">
        {getStatusIcon()}
        
        {state.isListening && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full border-2 border-blue-300 animate-ping opacity-75" />
            <div className="absolute w-10 h-10 rounded-full border-2 border-blue-400 animate-ping opacity-50 animation-delay-150" />
          </div>
        )}
      </div>

      {/* Status text and transcript */}
      <div className="flex-1 min-w-0">
        <div className="text-lg font-medium text-gray-900">
          {getStatusText()}
        </div>
        
        {state.transcript && (
          <div className="text-sm text-gray-600 mt-1 truncate">
            Heard: "{state.transcript}"
          </div>
        )}
      </div>

      {/* Enhanced sound wave visualization when listening */}
      {state.isListening && (
        <div className="flex items-center gap-1">
          {[...Array(8)].map((_, i) => {
            const height = [2, 4, 6, 8, 6, 4, 3, 2][i] || 4;
            return (
              <div
                key={i}
                className="w-1 bg-gradient-to-t from-blue-400 to-blue-600 rounded-full animate-bounce"
                style={{
                  height: `${height * 2}px`,
                  animationDelay: `${i * 0.15}s`,
                  animationDuration: '1.2s',
                  animationIterationCount: 'infinite'
                }}
              />
            );
          })}
        </div>
      )}
      
      {/* Processing indicator */}
      {state.isProcessing && (
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
          <div className="flex gap-1">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"
                style={{
                  animationDelay: `${i * 0.2}s`,
                  animationDuration: '1s'
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Enhanced version with more detailed feedback and external control
interface DetailedVoiceFeedbackProps {
  feedback: VoiceFeedbackState;
  supportedCommands?: string[];
  onCommand?: (command: string) => void;
  onStart?: () => void;
  onStop?: () => void;
  className?: string;
}

export function DetailedVoiceFeedback({ 
  feedback, 
  supportedCommands = ['next', 'previous', 'repeat', 'exit'], 
  onCommand,
  onStart,
  onStop,
  className 
}: DetailedVoiceFeedbackProps) {
  const [showCommands, setShowCommands] = useState(false);
  const { voiceState, startListening, stopListening } = useVoice();
  const [lastProcessedTranscript, setLastProcessedTranscript] = useState('');
  const [userInitiated, setUserInitiated] = useState(false);

  // Handle voice toggle
  const handleToggle = () => {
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

  return (
    <div className={cn('space-y-3', className)}>
      {/* Voice feedback display */}
      <VoiceFeedback state={feedback} />
      
      {/* Voice control button */}
      <div className="flex justify-center">
        <Button
          onClick={handleToggle}
          variant={voiceState.isListening ? "default" : "outline"}
          size="lg"
          className={cn(
            "w-16 h-16 rounded-full transition-all duration-200",
            voiceState.isListening && "bg-red-500 hover:bg-red-600 animate-pulse"
          )}
          data-testid="button-voice-toggle"
        >
          {voiceState.isListening ? (
            <MicOff className="h-8 w-8" />
          ) : (
            <Mic className="h-8 w-8" />
          )}
        </Button>
      </div>
      
      {/* Command suggestions */}
      <div className="text-center">
        <button
          onClick={() => setShowCommands(!showCommands)}
          className="text-sm text-gray-600 hover:text-gray-800 underline"
        >
          {showCommands ? 'Hide' : 'Show'} voice commands
        </button>
        
        {showCommands && (
          <div className="mt-2 p-3 bg-gray-100 rounded-lg">
            <div className="text-sm font-medium text-gray-700 mb-2">
              Try saying:
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              {supportedCommands.map((cmd) => (
                <span
                  key={cmd}
                  className="px-2 py-1 bg-white rounded text-sm text-gray-600 border"
                >
                  "{cmd}"
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Floating voice indicator for minimal UI impact
export function FloatingVoiceIndicator({ state }: { state: VoiceFeedbackState }) {
  if (!state.isListening && !state.isProcessing && !state.isRecognized && !state.error) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right-2">
      <VoiceFeedback 
        state={state} 
        className="shadow-lg max-w-xs"
      />
    </div>
  );
}