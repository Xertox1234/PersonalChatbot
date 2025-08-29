import OpenAI from 'openai';
import { storage } from '../storage';
import { createHash } from 'crypto';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface TTSOptions {
  voice?: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
  speed?: number; // 0.25 to 4.0
  format?: 'mp3' | 'opus' | 'aac' | 'flac';
}

export class TTSService {
  private static instance: TTSService;

  static getInstance(): TTSService {
    if (!TTSService.instance) {
      TTSService.instance = new TTSService();
    }
    return TTSService.instance;
  }

  /**
   * Generates a hash for caching TTS audio based on text and voice settings
   */
  private generateCacheKey(text: string, options: TTSOptions): string {
    const content = `${text}|${options.voice || 'alloy'}|${options.speed || 1.0}`;
    return createHash('md5').update(content).digest('hex');
  }

  /**
   * Converts text to speech using OpenAI TTS with caching
   */
  async generateSpeech(text: string, options: TTSOptions = {}): Promise<Buffer> {
    const cacheKey = this.generateCacheKey(text, options);
    
    try {
      // Check if audio is already cached
      const cached = await storage.getTtsAudio(cacheKey);
      if (cached) {
        console.log(`TTS cache hit for text: "${text.substring(0, 50)}..."`);
        await storage.updateTtsAudioLastUsed(cacheKey);
        return Buffer.from(cached.audioData, 'base64');
      }

      console.log(`TTS cache miss, generating audio for: "${text.substring(0, 50)}..."`);
      
      // Generate new audio using OpenAI TTS
      const response = await openai.audio.speech.create({
        model: 'tts-1', // Use tts-1 for faster generation, tts-1-hd for higher quality
        voice: options.voice || 'alloy',
        input: text,
        speed: options.speed || 1.0,
        response_format: options.format || 'mp3',
      });

      const audioBuffer = Buffer.from(await response.arrayBuffer());
      const audioBase64 = audioBuffer.toString('base64');

      // Cache the generated audio
      await storage.cacheTtsAudio({
        textHash: cacheKey,
        text: text,
        voice: options.voice || 'alloy',
        speed: (options.speed || 1.0).toString(),
        audioData: audioBase64,
        mimeType: `audio/${options.format || 'mp3'}`,
        fileSize: audioBuffer.length,
        duration: this.estimateAudioDuration(text), // Rough estimate
      });

      console.log(`TTS audio cached for text: "${text.substring(0, 50)}..."`);
      return audioBuffer;
    } catch (error) {
      console.error('Error generating TTS audio:', error);
      throw new Error('Failed to generate speech audio');
    }
  }

  /**
   * Generates speech for tour steps with optimized settings for seniors
   */
  async generateTourSpeech(text: string): Promise<Buffer> {
    return this.generateSpeech(text, {
      voice: 'nova', // Clear, natural female voice
      speed: 0.85, // Slightly slower for seniors
      format: 'mp3',
    });
  }

  /**
   * Rough estimation of audio duration based on text length and speed
   * Average speaking rate: ~150 words per minute at normal speed
   */
  private estimateAudioDuration(text: string, speed: number = 1.0): number {
    const words = text.split(/\s+/).length;
    const wordsPerMinute = 150 * speed; // Adjust for speed
    const durationMinutes = words / wordsPerMinute;
    return Math.round(durationMinutes * 60 * 1000); // Convert to milliseconds
  }

  /**
   * Cleans up old cached audio files (older than 30 days)
   * This should be run periodically to manage storage
   */
  async cleanupOldCache(): Promise<void> {
    // This would require additional database query methods
    // For now, we rely on database cleanup or manual maintenance
    console.log('TTS cache cleanup not implemented yet');
  }

  /**
   * Gets cache statistics for monitoring
   */
  async getCacheStats(): Promise<{ totalFiles: number; totalSize: number }> {
    // This would require additional database aggregation methods
    // For now, return placeholder values
    return { totalFiles: 0, totalSize: 0 };
  }
}

export const ttsService = TTSService.getInstance();