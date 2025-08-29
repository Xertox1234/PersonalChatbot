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
  const [isCapturing, setIsCapturing] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Add diagnostic information
  const addDiagnostic = (message: string) => {
    console.log('Camera Diagnostic:', message);
    setDiagnostics(prev => [...prev, message]);
  };

  const startCamera = useCallback(async () => {
    try {
      // Check secure context first (HTTPS required)
      if (!window.isSecureContext) {
        throw new Error('Camera requires HTTPS or localhost. Current site is not secure.');
      }
      
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported on this device');
      }
      
      addDiagnostic(`Secure context: ${window.isSecureContext}`);
      addDiagnostic(`Protocol: ${window.location.protocol}`);
      addDiagnostic('Starting camera initialization...');
      
      // List available devices for debugging
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter(d => d.kind === 'videoinput');
        addDiagnostic(`Found ${cameras.length} cameras: [${cameras.map(c => c.label || 'Unnamed camera').join(', ')}]`);
      } catch (enumError) {
        const errorMsg = enumError instanceof Error ? enumError.message : String(enumError);
        addDiagnostic(`Device enumeration failed: ${errorMsg}`);
      }

      // Try with environment camera first (back camera on mobile)
      let constraints: MediaStreamConstraints = {
        video: { 
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };

      let mediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (backCameraError) {
        console.warn('Back camera not available, trying any camera:', backCameraError);
        try {
          // Fallback to any available camera with basic constraints
          constraints = {
            video: { 
              width: { ideal: 1920 },
              height: { ideal: 1080 }
            }
          };
          mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (basicError) {
          console.warn('Basic camera constraints failed, trying minimal:', basicError);
          // Last resort - just ask for video
          constraints = { video: true };
          mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        }
      }
      
      setStream(mediaStream);
      addDiagnostic(`Got media stream with ${mediaStream.getVideoTracks().length} video tracks`);
      
      if (videoRef.current) {
        addDiagnostic('Setting video srcObject...');
        const video = videoRef.current;
        
        // Ensure video is properly configured
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;
        
        video.srcObject = mediaStream;
        addDiagnostic('Video srcObject set, checking if stream is active...');
        
        // Check stream status
        const videoTrack = mediaStream.getVideoTracks()[0];
        if (videoTrack) {
          addDiagnostic(`Video track: enabled=${videoTrack.enabled}, readyState=${videoTrack.readyState}, muted=${videoTrack.muted}`);
        }
        
        // Add multiple event listeners to catch when video is ready
        const handleVideoReady = () => {
          if (videoRef.current) {
            const width = videoRef.current.videoWidth;
            const height = videoRef.current.videoHeight;
            const readyState = videoRef.current.readyState;
            addDiagnostic(`Video event - dimensions: ${width}x${height}, readyState: ${readyState}`);
            
            if (width > 0 && height > 0) {
              addDiagnostic(`Camera ready! ${width}x${height}`);
              setIsVideoReady(true);
            }
          }
        };
        
        videoRef.current.addEventListener('loadedmetadata', handleVideoReady);
        videoRef.current.addEventListener('canplay', handleVideoReady);
        videoRef.current.addEventListener('loadeddata', handleVideoReady);
        
        // Also check periodically in case events don't fire
        const checkInterval = setInterval(() => {
          if (videoRef.current) {
            const width = videoRef.current.videoWidth;
            const height = videoRef.current.videoHeight;
            const readyState = videoRef.current.readyState;
            const paused = videoRef.current.paused;
            
            if (width > 0 && height > 0) {
              addDiagnostic(`Camera ready via interval check: ${width}x${height}`);
              setIsVideoReady(true);
              clearInterval(checkInterval);
            } else {
              // Periodic diagnostic update
              if (Date.now() % 2000 < 200) { // Every ~2 seconds
                addDiagnostic(`Checking: ${width}x${height}, readyState=${readyState}, paused=${paused}`);
              }
            }
          }
        }, 200); // Check more frequently
        
        // Clear interval after 15 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          // If still not ready after 15 seconds, enable anyway as fallback
          if (!isVideoReady) {
            console.warn('Camera failed to initialize after 15 seconds - enabling capture as fallback');
            setIsVideoReady(true);
          }
        }, 15000);
        
        // Add error handler first
        videoRef.current.addEventListener('error', (e) => {
          addDiagnostic(`Video element error: ${e}`);
        });
        
        // Wait a moment for srcObject to be set, then start playing
        setTimeout(async () => {
          if (videoRef.current) {
            addDiagnostic('Attempting to play video...');
            try {
              await videoRef.current.play();
              addDiagnostic('Video play() succeeded');
            } catch (playError) {
              const errorMsg = playError instanceof Error ? `${playError.name} - ${playError.message}` : String(playError);
              addDiagnostic(`Video play() failed: ${errorMsg}`);
              
              // Try alternative approach - load then play
              try {
                videoRef.current.load();
                await videoRef.current.play();
                addDiagnostic('Video play() succeeded after load()');
              } catch (secondError) {
                const secondErrorMsg = secondError instanceof Error ? `${secondError.name} - ${secondError.message}` : String(secondError);
                addDiagnostic(`Second play attempt failed: ${secondErrorMsg}`);
              }
            }
          }
        }, 100);
      }
      // Check video element status after a brief delay
      setTimeout(() => {
        if (videoRef.current) {
          const video = videoRef.current;
          addDiagnostic(`Video status check: paused=${video.paused}, readyState=${video.readyState}, networkState=${video.networkState}`);
          addDiagnostic(`Video dimensions: ${video.videoWidth}x${video.videoHeight}, element size: ${video.clientWidth}x${video.clientHeight}`);
        }
      }, 1000);
      
      addDiagnostic('Camera stream setup complete');
    } catch (error) {
      console.error('Error accessing camera:', error);
      let errorMessage = "Unable to access camera. Please check permissions.";
      
      if (error instanceof DOMException) {
        switch (error.name) {
          case 'NotAllowedError':
          case 'PermissionDeniedError':
            errorMessage = "Camera access denied. Please click 'Allow' when prompted and refresh the page if needed.";
            break;
          case 'NotFoundError':
          case 'DevicesNotFoundError':
            errorMessage = "No camera found on this device.";
            break;
          case 'NotReadableError':
          case 'TrackStartError':
            errorMessage = "Camera is being used by another application. Please close other apps using the camera.";
            break;
          case 'OverconstrainedError':
            errorMessage = "Camera constraints cannot be satisfied. Trying with basic settings...";
            break;
          case 'TypeError':
            errorMessage = "Invalid camera configuration or insecure context.";
            break;
          case 'NotSupportedError':
            errorMessage = "Camera not supported on this device.";
            break;
        }
      } else if (error instanceof Error && error.message?.includes('HTTPS')) {
        errorMessage = "Camera requires a secure connection (HTTPS). Please use HTTPS or localhost.";
      }
      
      toast({
        title: "Camera Access Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  }, [toast]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      setIsVideoReady(false);
    }
  }, [stream]);

  const capturePhoto = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) {
      toast({
        title: "Capture Error",
        description: "Camera not ready. Please wait for the camera to load.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      // Check if video is actually playing and has dimensions
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        // Try to wait a bit and check again
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (video.videoWidth === 0 || video.videoHeight === 0) {
          // Use default dimensions if video dimensions are unavailable
          canvas.width = 640;
          canvas.height = 480;
          console.warn('Using default canvas dimensions as video dimensions unavailable');
        } else {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
      } else {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }
      
      ctx?.drawImage(video, 0, 0);
      
      const fullImageData = canvas.toDataURL('image/jpeg', 0.8);
      const imageBase64 = fullImageData.split(',')[1];
      
      console.log('Capturing photo - video dimensions:', video.videoWidth, 'x', video.videoHeight);
      console.log('Image data length:', imageBase64.length);
      
      // Send to OCR and AI analysis
      const response = await fetch('/api/ocr/analyze-medication', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ imageBase64 }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze medication photo');
      }

      const result = await response.json();
      
      if (result.medicationAnalysis.confidence < 0.5) {
        toast({
          title: "Low Confidence Detection",
          description: "Please try taking a clearer photo or enter medication details manually.",
          variant: "destructive",
        });
        return;
      }

      // Pass detected medication data to parent
      onMedicationDetected({
        ...result.medicationAnalysis,
        patientId,
        imageUrl: fullImageData,
      });
      
      toast({
        title: "Medication Detected",
        description: `Found: ${result.medicationAnalysis.name}`,
      });
      
      onClose();
    } catch (error) {
      console.error('Error capturing medication photo:', error);
      let errorMessage = "Failed to analyze medication photo. Please try again.";
      
      if (error instanceof Error && error.message && error.message.includes('Video stream not ready')) {
        errorMessage = "Camera is still loading. Please wait a moment and try again.";
      }
      
      toast({
        title: "Photo Capture Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [toast, onMedicationDetected, patientId, onClose]);

  const handleVoiceCommand = (command: string) => {
    // Process voice description of medication
    toast({
      title: "Voice Description Received",
      description: `"${command}" - Processing medication details...`,
    });
    
    // In a real implementation, this would process the voice description
    // and extract medication information using Claude AI
  };

  // Start camera when modal opens
  useEffect(() => {
    if (isOpen && !stream) {
      startCamera();
    }
    if (!isOpen && stream) {
      stopCamera();
    }
    
    // Cleanup function to stop camera when component unmounts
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
              <div className="relative w-full h-full">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  data-testid="video-camera-preview"
                />
                {!isVideoReady && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="text-center text-white">
                      <Camera className="h-8 w-8 mx-auto mb-2 animate-pulse" />
                      <p className="text-sm">Camera loading...</p>
                    </div>
                  </div>
                )}
              </div>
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
              {isProcessing ? 'Processing...' : (!stream ? 'Starting Camera...' : (!isVideoReady ? 'Camera Loading...' : 'Capture'))}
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
          
          {/* Diagnostic Information */}
          {diagnostics.length > 0 && (
            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground mb-2">Camera Diagnostics:</p>
              <div className="max-h-32 overflow-y-auto text-xs text-muted-foreground space-y-1">
                {diagnostics.map((msg, idx) => (
                  <div key={idx} className="font-mono">• {msg}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
