import { useState, useRef, useCallback, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Camera, X, Mic } from 'lucide-react';
import { VoiceInterface } from './VoiceInterface';

interface MedicationCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMedicationDetected: (medicationData: any) => void;
  patientId: string;
}

export function MedicationCameraModal({ 
  isOpen, 
  onClose, 
  onMedicationDetected,
  patientId 
}: MedicationCameraModalProps) {
  const { toast } = useToast();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = useCallback(async () => {
    try {
      // Simple, working camera request
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: true 
      });
      
      setStream(mediaStream);
      
      // Directly set and play video
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(console.warn);
        };
        // Also try to play immediately
        videoRef.current.play().catch(console.warn);
      }
    } catch (error) {
      toast({
        title: "Camera Error",
        description: "Could not access camera. Please check permissions.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const capturePhoto = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !stream) {
      toast({
        title: "Error",
        description: "Camera not ready",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      // Set canvas size to video size or default
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      // Draw current video frame
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      const imageBase64 = imageData.split(',')[1];
      
      // Send to OCR
      const response = await fetch('/api/ocr/analyze-medication', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ imageBase64 }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze photo');
      }

      const result = await response.json();
      
      // Pass result to parent
      onMedicationDetected({
        ...result.medicationAnalysis,
        patientId,
        imageUrl: imageData,
      });
      
      toast({
        title: "Photo Captured",
        description: "Analyzing medication...",
      });
      
      onClose();
    } catch (error) {
      toast({
        title: "Capture Failed",
        description: "Could not capture photo. Try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [toast, onMedicationDetected, patientId, onClose, stream]);

  const handleVoiceCommand = (command: string) => {
    toast({
      title: "Voice Command",
      description: `Processing: "${command}"`,
    });
  };

  // Start camera when modal opens
  useEffect(() => {
    if (isOpen && !stream) {
      startCamera();
    }
    if (!isOpen && stream) {
      stopCamera();
    }
    
    return () => {
      if (stream) {
        stopCamera();
      }
    };
  }, [isOpen, stream, startCamera, stopCamera]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg" data-testid="modal-medication-camera">
        <DialogHeader>
          <DialogTitle>
            <div className="text-center">
              <h3 className="text-xl font-semibold text-foreground mb-2">Add Medication</h3>
              <p className="text-base text-muted-foreground font-normal">
                Take a photo of the medication bottle or package
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Camera Preview */}
          <div className="relative bg-muted rounded-lg h-64 overflow-hidden">
            {stream ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                data-testid="video-camera-preview"
              />
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <Camera className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-base text-muted-foreground">Starting camera...</p>
                </div>
              </div>
            )}
            
            <canvas
              ref={canvasRef}
              className="hidden"
            />
          </div>
          
          {/* Action Buttons */}
          <div className="flex space-x-3">
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1 touch-target py-3 text-base font-medium"
              data-testid="button-close-camera"
            >
              Cancel
            </Button>
            <Button
              onClick={capturePhoto}
              disabled={!stream || isProcessing}
              className="flex-1 touch-target bg-secondary hover:bg-secondary/90 text-secondary-foreground py-3 text-base font-medium"
              data-testid="button-capture-photo"
            >
              <Camera className="h-4 w-4 mr-2" />
              {isProcessing ? 'Processing...' : 'Capture'}
            </Button>
          </div>
          
          {/* Voice Alternative */}
          <div className="pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground text-center mb-2">
              Or describe the medication with voice:
            </p>
            <VoiceInterface
              onCommand={handleVoiceCommand}
              className="justify-center"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}