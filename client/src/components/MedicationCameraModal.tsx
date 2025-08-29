import { useState, useRef, useCallback, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, X, Mic, Check, RotateCcw } from 'lucide-react';
import { VoiceInterface } from './VoiceInterface';

interface MedicationCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMedicationDetected: (medicationData: any) => void;
  patientId: string;
}

interface CaptureResult {
  imageUrl: string;
  ocrResult: any;
  medicationAnalysis: any;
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
  const [captureResult, setCaptureResult] = useState<CaptureResult | null>(null);
  const [step, setStep] = useState<'camera' | 'review' | 'edit'>('camera');
  
  // Form data for editing
  const [medicationName, setMedicationName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [instructions, setInstructions] = useState('');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = useCallback(async () => {
    try {
      console.log('Starting camera...');
      console.log('Location protocol:', window.location.protocol);
      console.log('Is secure context:', window.isSecureContext);
      
      // Check if we have camera permissions
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported in this browser');
      }

      // Try different camera configurations
      let mediaStream;
      try {
        // First try with back camera preference (mobile)
        mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640, max: 1280 },
            height: { ideal: 480, max: 720 },
            facingMode: 'environment'
          } 
        });
      } catch (backCameraError) {
        console.log('Back camera failed, trying any camera:', backCameraError.message);
        try {
          // Fallback to any available camera
          mediaStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              width: { ideal: 640 },
              height: { ideal: 480 }
            } 
          });
        } catch (anyCameraError) {
          console.log('Any camera failed, trying basic video:', anyCameraError.message);
          // Last resort: basic video request
          mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
        }
      }
      
      console.log('Got media stream, tracks:', mediaStream.getVideoTracks().length);
      setStream(mediaStream);
      
      // Set video source and ensure it plays
      if (videoRef.current) {
        console.log('Setting video source');
        const video = videoRef.current;
        
        // Set all required attributes
        video.srcObject = mediaStream;
        video.autoplay = true;
        video.playsInline = true;
        video.muted = true;
        
        // Wait for metadata and play
        const playVideo = () => {
          console.log(`Video ready: ${video.videoWidth}x${video.videoHeight}`);
          video.play().then(() => {
            console.log('Video playing successfully');
          }).catch(e => {
            console.warn('Video play failed:', e);
            // Try again after a short delay
            setTimeout(() => video.play().catch(console.warn), 500);
          });
        };
        
        if (video.readyState >= 1) {
          playVideo();
        } else {
          video.onloadedmetadata = playVideo;
          video.oncanplay = playVideo;
        }
      }
    } catch (error) {
      console.error('Camera error:', error);
      let errorMessage = "Could not access camera. Please check permissions.";
      
      if (error.message.includes('Permission denied') || error.name === 'NotAllowedError') {
        errorMessage = "Camera permission denied. Please allow camera access and try again.";
      } else if (error.message.includes('not found') || error.name === 'NotFoundError') {
        errorMessage = "No camera found on this device.";
      } else if (!window.isSecureContext) {
        errorMessage = "Camera requires HTTPS. Please use a secure connection.";
      } else if (error.message.includes('not supported')) {
        errorMessage = "Camera not supported in this browser.";
      }
      
      toast({
        title: "Camera Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  }, [toast]);

  const stopCamera = useCallback(() => {
    console.log('Stopping camera');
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
      
      // Set canvas size to video size
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      console.log(`Capturing ${canvas.width}x${canvas.height} image`);
      
      // Draw current video frame
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageUrl = canvas.toDataURL('image/jpeg', 0.8);
      const imageBase64 = imageUrl.split(',')[1];
      
      console.log('Sending to OCR...');
      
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
      console.log('OCR result:', result);
      
      // Store capture result and move to review step
      setCaptureResult({
        imageUrl,
        ocrResult: result.ocrResult,
        medicationAnalysis: result.medicationAnalysis
      });
      
      // Pre-fill form with detected data
      setMedicationName(result.medicationAnalysis.name || '');
      setDosage(result.medicationAnalysis.dosage || '');
      setFrequency(result.medicationAnalysis.frequency || '');
      setInstructions(result.medicationAnalysis.instructions || '');
      
      setStep('review');
      stopCamera(); // Stop camera once we have captured
      
      toast({
        title: "Photo Captured!",
        description: "Review the detected information below",
      });
      
    } catch (error) {
      console.error('Capture error:', error);
      toast({
        title: "Capture Failed",
        description: "Could not capture photo. Try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [toast, stream, stopCamera]);

  const retakePhoto = () => {
    setCaptureResult(null);
    setStep('camera');
    startCamera();
  };

  const saveMedication = () => {
    if (!captureResult) return;
    
    // Pass medication data to parent
    onMedicationDetected({
      name: medicationName,
      dosage,
      frequency,
      instructions,
      patientId,
      imageUrl: captureResult.imageUrl,
      confidence: captureResult.medicationAnalysis.confidence || 0.6,
    });
    
    toast({
      title: "Medication Added!",
      description: `${medicationName} has been added successfully`,
    });
    
    // Reset and close
    handleClose();
  };

  const handleClose = () => {
    stopCamera();
    setCaptureResult(null);
    setStep('camera');
    setMedicationName('');
    setDosage('');
    setFrequency('');
    setInstructions('');
    onClose();
  };

  const handleVoiceCommand = (command: string) => {
    toast({
      title: "Voice Command",
      description: `Processing: "${command}"`,
    });
  };

  // Start camera when modal opens
  useEffect(() => {
    if (isOpen && step === 'camera' && !stream) {
      startCamera();
    } else if (!isOpen || step !== 'camera') {
      // Only stop camera when modal closes or leaving camera step
      if (stream) {
        stopCamera();
      }
    }
  }, [isOpen, step]); // Removed stream, startCamera, stopCamera from dependencies

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="modal-medication-camera">
        <DialogHeader>
          <DialogTitle>
            <div className="text-center">
              <h3 className="text-xl font-semibold text-foreground mb-2">
                {step === 'camera' ? 'Add Medication' : 'Review Captured Medication'}
              </h3>
              <p className="text-base text-muted-foreground font-normal">
                {step === 'camera' 
                  ? 'Take a photo of the medication bottle or package'
                  : 'Review and edit the detected medication information'
                }
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {step === 'camera' && (
            <>
              {/* Camera Preview */}
              <div className="relative bg-muted rounded-lg h-64 overflow-hidden border-2 border-border">
                {stream ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover bg-black"
                      data-testid="video-camera-preview"
                      style={{ 
                        transform: 'scaleX(-1)',
                        minHeight: '256px',
                        display: 'block'
                      }}
                    />
                    <div className="absolute top-2 right-2 bg-green-500 w-3 h-3 rounded-full"></div>
                    <div className="absolute bottom-2 left-2 text-xs text-white bg-black bg-opacity-50 px-2 py-1 rounded">
                      Camera Active
                    </div>
                  </>
                ) : (
                  <div className="h-full flex items-center justify-center">
                    <div className="text-center">
                      <Camera className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-base text-muted-foreground">Starting camera...</p>
                    </div>
                  </div>
                )}
                
                <canvas ref={canvasRef} className="hidden" />
              </div>
              
              {/* Camera Action Buttons */}
              <div className="flex space-x-3">
                <Button
                  onClick={handleClose}
                  variant="outline"
                  className="flex-1 touch-target py-3 text-base font-medium"
                  data-testid="button-close-camera"
                >
                  Cancel
                </Button>
                <Button
                  onClick={capturePhoto}
                  disabled={!stream || isProcessing}
                  className="flex-1 touch-target bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-medium"
                  data-testid="button-capture-photo"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  {isProcessing ? 'Processing...' : 'Capture Photo'}
                </Button>
              </div>
            </>
          )}

          {step === 'review' && captureResult && (
            <>
              {/* Captured Image */}
              <div className="relative bg-muted rounded-lg overflow-hidden border-2 border-border">
                <img 
                  src={captureResult.imageUrl} 
                  alt="Captured medication"
                  className="w-full h-48 object-cover"
                  style={{ transform: 'scaleX(-1)' }} // Un-mirror the captured image
                />
                <div className="absolute top-2 right-2 bg-blue-500 text-white px-2 py-1 rounded text-xs">
                  Captured
                </div>
              </div>

              {/* OCR Results Display */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium text-sm mb-2">Detected Information:</h4>
                <div className="text-sm text-muted-foreground space-y-1">
                  <div><strong>Name:</strong> {captureResult.medicationAnalysis.name || 'Not detected'}</div>
                  <div><strong>Dosage:</strong> {captureResult.medicationAnalysis.dosage || 'Not detected'}</div>
                  <div><strong>Frequency:</strong> {captureResult.medicationAnalysis.frequency || 'Not detected'}</div>
                  <div><strong>OCR Text:</strong> {captureResult.ocrResult.ocrText || 'No text detected'}</div>
                </div>
              </div>

              {/* Editable Form */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label htmlFor="medication-name" className="text-base">Medication Name *</Label>
                    <Input
                      id="medication-name"
                      value={medicationName}
                      onChange={(e) => setMedicationName(e.target.value)}
                      placeholder="Enter medication name"
                      className="text-base py-2"
                      data-testid="input-medication-name"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="dosage" className="text-base">Dosage</Label>
                      <Input
                        id="dosage"
                        value={dosage}
                        onChange={(e) => setDosage(e.target.value)}
                        placeholder="e.g., 10mg"
                        className="text-base py-2"
                        data-testid="input-dosage"
                      />
                    </div>
                    <div>
                      <Label htmlFor="frequency" className="text-base">Frequency</Label>
                      <Input
                        id="frequency"
                        value={frequency}
                        onChange={(e) => setFrequency(e.target.value)}
                        placeholder="e.g., Once daily"
                        className="text-base py-2"
                        data-testid="input-frequency"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="instructions" className="text-base">Instructions</Label>
                    <Textarea
                      id="instructions"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Additional instructions or notes"
                      className="text-base min-h-[80px]"
                      data-testid="textarea-instructions"
                    />
                  </div>
                </div>
              </div>

              {/* Review Action Buttons */}
              <div className="flex space-x-3">
                <Button
                  onClick={retakePhoto}
                  variant="outline"
                  className="flex-1 touch-target py-3 text-base font-medium"
                  data-testid="button-retake-photo"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Retake Photo
                </Button>
                <Button
                  onClick={saveMedication}
                  disabled={!medicationName.trim()}
                  className="flex-1 touch-target bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-medium"
                  data-testid="button-save-medication"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Save Medication
                </Button>
              </div>
            </>
          )}
          
          {/* Voice Alternative (always visible) */}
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