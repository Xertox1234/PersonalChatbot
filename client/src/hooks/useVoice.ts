import { useState, useCallback, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

export interface VoiceState {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  confidence: number;
}

export interface VoiceCommandResult {
  intent: string;
  entities: Record<string, any>;
  confidence: number;
  requiresConfirmation: boolean;
}

export function useVoice() {
  const { toast } = useToast();
  const [voiceState, setVoiceState] = useState<VoiceState>({
    isListening: false,
    isSupported: false,
    transcript: '',
    confidence: 0,
  });

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check for speech recognition support
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        setVoiceState(prev => ({ ...prev, isListening: true }));
      };

      recognition.onresult = (event: any) => {
        const result = event.results[0];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence;
        
        setVoiceState(prev => ({
          ...prev,
          transcript,
          confidence: confidence || 0.8,
          isListening: false,
        }));
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setVoiceState(prev => ({ ...prev, isListening: false }));
        
        if (event.error !== 'aborted') {
          toast({
            title: "Voice Recognition Error",
            description: "Please try again or use text input instead.",
            variant: "destructive",
          });
        }
      };

      recognition.onend = () => {
        setVoiceState(prev => ({ ...prev, isListening: false }));
      };

      recognitionRef.current = recognition;
      setVoiceState(prev => ({ ...prev, isSupported: true }));
    } else {
      setVoiceState(prev => ({ ...prev, isSupported: false }));
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [toast]);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !voiceState.isListening) {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Failed to start speech recognition:', error);
        toast({
          title: "Voice Recognition Unavailable",
          description: "Please use text input instead.",
          variant: "destructive",
        });
      }
    }
  }, [voiceState.isListening, toast]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && voiceState.isListening) {
      recognitionRef.current.abort();
    }
  }, [voiceState.isListening]);

  const processCommand = useCallback(async (command: string): Promise<VoiceCommandResult> => {
    try {
      const response = await fetch('/api/voice/process-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ command }),
      });

      if (!response.ok) {
        throw new Error('Failed to process voice command');
      }

      return await response.json();
    } catch (error) {
      console.error('Error processing voice command:', error);
      throw error;
    }
  }, []);

  return {
    voiceState,
    startListening,
    stopListening,
    processCommand,
  };
}
