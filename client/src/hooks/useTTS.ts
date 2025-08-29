import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export interface TTSOptions {
  voice?: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
  speed?: number; // 0.25 to 4.0
}

interface TTSRequestBody {
  text: string;
  voice?: string;
  speed?: number;
}

interface TTSError {
  message: string;
}

export function useTTS() {
  const generateSpeech = useMutation<ArrayBuffer, TTSError, TTSRequestBody>({
    mutationFn: async ({ text, voice, speed }) => {
      const response = await apiRequest('POST', '/api/tts/generate', { text, voice, speed });
      return await response.arrayBuffer();
    }
  });

  const generateTourSpeech = useMutation<ArrayBuffer, TTSError, { text: string }>({
    mutationFn: async ({ text }) => {
      const response = await apiRequest('POST', '/api/tts/tour', { text });
      return await response.arrayBuffer();
    }
  });

  const playAudio = (audioBuffer: ArrayBuffer): Promise<void> => {
    return new Promise((resolve, reject) => {
      try {
        const audioBlob = new Blob([audioBuffer], { type: 'audio/mpeg' });
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        audio.onended = () => {
          URL.revokeObjectURL(audioUrl);
          resolve();
        };

        audio.onerror = () => {
          URL.revokeObjectURL(audioUrl);
          reject(new Error('Audio playback failed'));
        };

        audio.play().catch(reject);
      } catch (error) {
        reject(error);
      }
    });
  };

  const speak = async (text: string, options: TTSOptions = {}): Promise<void> => {
    try {
      const audioBuffer = await generateSpeech.mutateAsync({
        text,
        voice: options.voice,
        speed: options.speed
      });
      await playAudio(audioBuffer);
    } catch (error) {
      console.error('TTS error:', error);
      throw error;
    }
  };

  const speakTourText = async (text: string): Promise<void> => {
    try {
      const audioBuffer = await generateTourSpeech.mutateAsync({ text });
      await playAudio(audioBuffer);
    } catch (error) {
      console.error('Tour TTS error:', error);
      throw error;
    }
  };

  return {
    speak,
    speakTourText,
    isGenerating: generateSpeech.isPending || generateTourSpeech.isPending,
    error: generateSpeech.error || generateTourSpeech.error,
  };
}

// Utility function to provide fallback to browser speech synthesis
export function useTTSWithFallback() {
  const tts = useTTS();

  const speakWithFallback = async (text: string, options: TTSOptions = {}): Promise<void> => {
    try {
      // Try OpenAI TTS first
      await tts.speak(text, options);
    } catch (error) {
      console.warn('OpenAI TTS failed, falling back to browser speech synthesis:', error);
      
      // Fallback to browser speech synthesis
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = options.speed || 0.85; // Slower for seniors
        utterance.volume = 1.0;
        
        return new Promise((resolve, reject) => {
          utterance.onend = () => resolve();
          utterance.onerror = reject;
          speechSynthesis.speak(utterance);
        });
      } else {
        throw new Error('Speech synthesis not supported');
      }
    }
  };

  const speakTourWithFallback = async (text: string): Promise<void> => {
    try {
      // Try OpenAI TTS first
      await tts.speakTourText(text);
    } catch (error) {
      console.warn('OpenAI tour TTS failed, falling back to browser speech synthesis:', error);
      
      // Fallback to browser speech synthesis with tour-optimized settings
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.75; // Even slower for tour instructions
        utterance.volume = 1.0;
        utterance.pitch = 1.0;
        
        return new Promise((resolve, reject) => {
          utterance.onend = () => resolve();
          utterance.onerror = reject;
          speechSynthesis.speak(utterance);
        });
      } else {
        throw new Error('Speech synthesis not supported');
      }
    }
  };

  return {
    speak: speakWithFallback,
    speakTourText: speakTourWithFallback,
    isGenerating: tts.isGenerating,
    error: tts.error,
  };
}