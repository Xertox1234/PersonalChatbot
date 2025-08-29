import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Mic, MicOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface VoiceInputFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'input' | 'textarea';
  className?: string;
  id?: string;
  'data-testid'?: string;
}

export function VoiceInputField({ 
  value, 
  onChange, 
  placeholder = '',
  type = 'input',
  className = '',
  id,
  'data-testid': testId
}: VoiceInputFieldProps) {
  const [isListening, setIsListening] = useState(false);
  const { toast } = useToast();

  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({
        title: "Voice Not Supported",
        description: "Voice input not supported in this browser",
        variant: "destructive",
      });
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    setIsListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onChange(transcript);
      toast({
        title: "Voice Input Captured",
        description: `Added: "${transcript}"`,
      });
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      toast({
        title: "Voice Input Failed",
        description: "Could not capture voice input. Try again.",
        variant: "destructive",
      });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const stopVoiceInput = () => {
    setIsListening(false);
  };

  const InputComponent = type === 'textarea' ? Textarea : Input;
  
  return (
    <div className="relative">
      <InputComponent
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${className} pr-12`}
        data-testid={testId}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={`absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0 ${
          isListening ? 'text-red-500' : 'text-muted-foreground hover:text-foreground'
        }`}
        onClick={isListening ? stopVoiceInput : startVoiceInput}
        data-testid={`${testId}-voice-button`}
      >
        {isListening ? (
          <MicOff className="h-4 w-4" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}