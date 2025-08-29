export interface OCRResult {
  text: string;
  confidence: number;
  boundingBoxes?: Array<{
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

export class OCRService {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.VERYFI_API_KEY || process.env.OCR_API_KEY || '';
    if (!this.apiKey) {
      console.warn('OCR API key not configured. OCR functionality will be limited.');
    }
  }

  async extractTextFromImage(imageBase64: string): Promise<OCRResult> {
    if (!this.apiKey) {
      throw new Error('OCR API key not configured');
    }

    try {
      // Using Veryfi API for prescription bottle OCR
      const response = await fetch('https://api.veryfi.com/api/v8/partner/documents/', {
        method: 'POST',
        headers: {
          'Authorization': `apikey ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          file_data: imageBase64,
          file_name: 'medication.jpg',
          categories: ['prescription', 'medication'],
          boost_mode: 1,
        }),
      });

      if (!response.ok) {
        throw new Error(`OCR API request failed: ${response.status}`);
      }

      const result = await response.json();
      
      // Extract relevant text from Veryfi response
      const extractedText = this.extractMedicationText(result);
      
      return {
        text: extractedText,
        confidence: result.confidence || 0.8,
        boundingBoxes: result.line_items?.map((item: any) => ({
          text: item.description || '',
          x: item.bbox?.x || 0,
          y: item.bbox?.y || 0,
          width: item.bbox?.width || 0,
          height: item.bbox?.height || 0,
        })) || [],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`OCR processing failed: ${message}`);
    }
  }

  private extractMedicationText(veryfiResult: any): string {
    // Extract relevant medication information from Veryfi response
    const lines = [];
    
    if (veryfiResult.vendor?.name) {
      lines.push(`Pharmacy: ${veryfiResult.vendor.name}`);
    }
    
    if (veryfiResult.line_items) {
      veryfiResult.line_items.forEach((item: any) => {
        if (item.description) {
          lines.push(item.description);
        }
        if (item.quantity) {
          lines.push(`Quantity: ${item.quantity}`);
        }
      });
    }
    
    // Add any additional text found
    if (veryfiResult.ocr_text) {
      lines.push(veryfiResult.ocr_text);
    }
    
    return lines.join('\n');
  }

  async extractMedicationFromPhoto(imageBase64: string): Promise<{
    ocrText: string;
    confidence: number;
  }> {
    try {
      const ocrResult = await this.extractTextFromImage(imageBase64);
      return {
        ocrText: ocrResult.text,
        confidence: ocrResult.confidence,
      };
    } catch (error) {
      // Fallback to basic text extraction if OCR service fails
      console.error('OCR service failed:', error);
      return {
        ocrText: 'OCR service unavailable. Please enter medication details manually.',
        confidence: 0,
      };
    }
  }
}

export const ocrService = new OCRService();
