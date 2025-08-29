import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Mic, MicOff, Volume2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

// TypeScript declarations for Speech Recognition API
interface SpeechRecognitionEvent extends Event {
  results: any;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface VoiceInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  className?: string;
  disabled?: boolean;
  id?: string;
  'data-testid'?: string;
  label?: string;
  showLabel?: boolean;
}

export function VoiceInput({
  value,
  onChange,
  placeholder = "Speak or type here...",
  multiline = false,
  rows = 3,
  className,
  disabled = false,
  id,
  'data-testid': testId,
  label,
  showLabel = false,
}: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Check if speech recognition is supported
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setIsSupported(true);
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      
      if (recognitionRef.current) {
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
          const transcript = event.results[0][0].transcript;
          onChange(value + (value ? ' ' : '') + transcript);
          setIsListening(false);
          
          // Provide audio feedback
          if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance("Got it");
            utterance.volume = 0.3;
            utterance.rate = 1.2;
            window.speechSynthesis.speak(utterance);
          }
          
          toast({
            title: "Voice input received",
            description: `Added: "${transcript}"`,
          });
        };

        recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
          
          let errorMessage = "Voice input failed. Please try again.";
          if (event.error === 'no-speech') {
            errorMessage = "No speech detected. Please try speaking again.";
          } else if (event.error === 'not-allowed') {
            errorMessage = "Microphone access denied. Please enable microphone permissions.";
          }
          
          toast({
            title: "Voice Input Error",
            description: errorMessage,
            variant: "destructive",
          });
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [onChange, value, toast]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      try {
        setIsListening(true);
        recognitionRef.current.start();
        
        // Provide audio feedback
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance("Listening");
          utterance.volume = 0.3;
          utterance.rate = 1.2;
          window.speechSynthesis.speak(utterance);
        }
      } catch (error) {
        console.error('Failed to start speech recognition:', error);
        setIsListening(false);
        toast({
          title: "Voice Input Error",
          description: "Failed to start voice input. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const InputComponent = multiline ? Textarea : Input;
  const inputProps = multiline ? { rows } : {};

  return (
    <div className="space-y-2">
      {showLabel && label && (
        <label htmlFor={id} className="text-lg font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
          {label}
        </label>
      )}
      <div className="relative">
        <InputComponent
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            "pr-16 text-lg min-h-[48px]", // Senior-friendly sizing
            multiline && "min-h-[120px]",
            className
          )}
          data-testid={testId}
          {...inputProps}
        />
        
        {isSupported && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(
                "h-10 w-10 rounded-full shrink-0", // 40px touch target minimum
                isListening && "bg-red-100 text-red-600 hover:bg-red-200",
                !isListening && "hover:bg-blue-100"
              )}
              onClick={isListening ? stopListening : startListening}
              disabled={disabled}
              data-testid={`${testId}-voice-button`}
              title={isListening ? "Stop voice input" : "Start voice input"}
            >
              {isListening ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
            </Button>
            
            {/* Audio playback button for confirmation */}
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-10 w-10 rounded-full shrink-0 hover:bg-blue-100"
                onClick={() => {
                  if ('speechSynthesis' in window && value) {
                    const utterance = new SpeechSynthesisUtterance(value);
                    utterance.rate = 0.9;
                    window.speechSynthesis.speak(utterance);
                  }
                }}
                disabled={disabled}
                title="Read text aloud"
                data-testid={`${testId}-speak-button`}
              >
                <Volume2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>
      
      {isListening && (
        <div className="flex items-center text-sm text-blue-600 animate-pulse">
          <Mic className="h-4 w-4 mr-2" />
          <span>Listening... Speak clearly into your microphone</span>
        </div>
      )}
      
      {!isSupported && (
        <div className="text-sm text-gray-500">
          Voice input not supported on this device
        </div>
      )}
    </div>
  );
}