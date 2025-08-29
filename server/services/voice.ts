export interface SpeechToTextResult {
  transcript: string;
  confidence: number;
  alternatives?: Array<{
    transcript: string;
    confidence: number;
  }>;
}

export class VoiceService {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.GOOGLE_SPEECH_API_KEY || process.env.SPEECH_API_KEY || '';
    if (!this.apiKey) {
      console.warn('Speech API key not configured. Voice functionality will use client-side Web Speech API only.');
    }
  }

  async speechToText(audioBase64: string): Promise<SpeechToTextResult> {
    if (!this.apiKey) {
      throw new Error('Speech API key not configured');
    }

    try {
      const response = await fetch('https://speech.googleapis.com/v1/speech:recognize', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          config: {
            encoding: 'WEBM_OPUS',
            sampleRateHertz: 48000,
            languageCode: 'en-US',
            model: 'medical',
            enableAutomaticPunctuation: true,
            enableWordTimeOffsets: false,
          },
          audio: {
            content: audioBase64,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Speech API request failed: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.results || result.results.length === 0) {
        return {
          transcript: '',
          confidence: 0,
        };
      }

      const primaryResult = result.results[0];
      const primaryAlternative = primaryResult.alternatives[0];

      return {
        transcript: primaryAlternative.transcript,
        confidence: primaryAlternative.confidence || 0,
        alternatives: primaryResult.alternatives.slice(1).map((alt: any) => ({
          transcript: alt.transcript,
          confidence: alt.confidence || 0,
        })),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Speech to text processing failed: ${message}`);
    }
  }

  async textToSpeech(text: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Speech API key not configured');
    }

    try {
      const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: { text },
          voice: {
            languageCode: 'en-US',
            name: 'en-US-Neural2-F', // Clear female voice for seniors
            ssmlGender: 'FEMALE',
          },
          audioConfig: {
            audioEncoding: 'MP3',
            speakingRate: 0.9, // Slightly slower for seniors
            pitch: 0,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Text-to-speech API request failed: ${response.status}`);
      }

      const result = await response.json();
      return result.audioContent; // Base64 encoded audio
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Text to speech processing failed: ${message}`);
    }
  }
}

export const voiceService = new VoiceService();
