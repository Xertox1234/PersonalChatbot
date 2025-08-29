import { useState, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, Check, RotateCcw } from 'lucide-react';
import { VoiceInterface } from './VoiceInterface';
import { VoiceInputField } from './VoiceInputField';
import Webcam from 'react-webcam';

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
  const [isProcessing, setIsProcessing] = useState(false);
  const [captureResult, setCaptureResult] = useState<CaptureResult | null>(null);
  const [step, setStep] = useState<'camera' | 'review'>('camera');
  
  // Form data for editing
  const [medicationName, setMedicationName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [dosage, setDosage] = useState('');
  const [quantity, setQuantity] = useState('');
  const [frequency, setFrequency] = useState('');
  const [instructions, setInstructions] = useState('');
  const [prescribedFor, setPrescribedFor] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [doctorPhone, setDoctorPhone] = useState('');
  const [pharmacyName, setPharmacyName] = useState('');
  const [pharmacyPhone, setPharmacyPhone] = useState('');
  const [pharmacyAddress, setPharmacyAddress] = useState('');
  const [prescriptionNumber, setPrescriptionNumber] = useState('');
  const [dateIssued, setDateIssued] = useState('');
  const [dateFilled, setDateFilled] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [refillsRemaining, setRefillsRemaining] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [warnings, setWarnings] = useState('');
  
  const webcamRef = useRef<Webcam>(null);

  const capturePhoto = useCallback(async () => {
    if (!webcamRef.current) {
      toast({
        title: "Error",
        description: "Camera not ready",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const imageUrl = webcamRef.current.getScreenshot();
      
      if (!imageUrl) {
        throw new Error('Failed to capture image');
      }
      
      const imageBase64 = imageUrl.split(',')[1];
      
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
      
      // Store capture result and move to review step
      setCaptureResult({
        imageUrl,
        ocrResult: result.ocrResult,
        medicationAnalysis: result.medicationAnalysis
      });
      
      // Pre-fill form with detected data
      const analysis = result.medicationAnalysis;
      setMedicationName(analysis.medicationName || analysis.name || '');
      setGenericName(analysis.genericName || '');
      setDosage(analysis.dosage || '');
      setQuantity(analysis.quantity || '');
      setFrequency(analysis.frequency || '');
      setInstructions(analysis.instructions || '');
      setPrescribedFor(analysis.prescribedFor || '');
      setDoctorName(analysis.doctorName || '');
      setDoctorPhone(analysis.doctorPhone || '');
      setPharmacyName(analysis.pharmacyName || '');
      setPharmacyPhone(analysis.pharmacyPhone || '');
      setPharmacyAddress(analysis.pharmacyAddress || '');
      setPrescriptionNumber(analysis.prescriptionNumber || '');
      setDateIssued(analysis.dateIssued || '');
      setDateFilled(analysis.dateFilled || '');
      setExpirationDate(analysis.expirationDate || '');
      setRefillsRemaining(analysis.refillsRemaining || '');
      setManufacturer(analysis.manufacturer || '');
      setWarnings(analysis.warnings || '');
      
      setStep('review');
      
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
  }, [toast]);

  const retakePhoto = () => {
    setCaptureResult(null);
    setStep('camera');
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
    // Reset state
    setCaptureResult(null);
    setStep('camera');
    setMedicationName('');
    setGenericName('');
    setDosage('');
    setQuantity('');
    setFrequency('');
    setInstructions('');
    setPrescribedFor('');
    setDoctorName('');
    setDoctorPhone('');
    setPharmacyName('');
    setPharmacyPhone('');
    setPharmacyAddress('');
    setPrescriptionNumber('');
    setDateIssued('');
    setDateFilled('');
    setExpirationDate('');
    setRefillsRemaining('');
    setManufacturer('');
    setWarnings('');
    onClose();
  };

  const handleVoiceCommand = (command: string) => {
    toast({
      title: "Voice Command",
      description: `Processing: "${command}"`,
    });
  };

  const videoConstraints = {
    width: 640,
    height: 480,
    facingMode: { ideal: "environment" } // Prefer back camera on mobile
  };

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
              <div className="relative bg-black rounded-lg h-64 overflow-hidden border-2 border-border">
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  screenshotFormat="image/jpeg"
                  videoConstraints={videoConstraints}
                  className="w-full h-full object-cover"
                  onUserMediaError={(error) => {
                    console.error('Webcam error:', error);
                    toast({
                      title: "Camera Error",
                      description: `Camera access failed: ${error.message || 'Permission denied or camera unavailable'}`,
                      variant: "destructive",
                    });
                  }}
                  data-testid="webcam-camera-preview"
                />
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
                  disabled={isProcessing}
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
                />
                <div className="absolute top-2 right-2 bg-blue-500 text-white px-2 py-1 rounded text-xs">
                  Captured
                </div>
              </div>

              {/* OCR Results Display */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium text-sm mb-2">Detected Information:</h4>
                <div className="text-sm text-muted-foreground space-y-1 max-h-32 overflow-y-auto">
                  <div><strong>Medication:</strong> {captureResult.medicationAnalysis.medicationName || captureResult.medicationAnalysis.name || 'Not detected'}</div>
                  <div><strong>Doctor:</strong> {captureResult.medicationAnalysis.doctorName || 'Not detected'}</div>
                  <div><strong>Pharmacy:</strong> {captureResult.medicationAnalysis.pharmacyName || 'Not detected'}</div>
                  <div><strong>RX Number:</strong> {captureResult.medicationAnalysis.prescriptionNumber || 'Not detected'}</div>
                  <div><strong>OCR Text:</strong> {captureResult.ocrResult.ocrText || 'No text detected'}</div>
                </div>
              </div>

              {/* Comprehensive Prescription Form */}
              <div className="space-y-6">
                {/* Medication Information */}
                <div className="space-y-4">
                  <h4 className="font-medium text-base border-b border-border pb-1">Medication Information</h4>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="medication-name" className="text-base">Medication Name *</Label>
                      <VoiceInputField
                        id="medication-name"
                        value={medicationName}
                        onChange={setMedicationName}
                        placeholder="Enter medication name"
                        className="text-base py-2"
                        data-testid="input-medication-name"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="generic-name" className="text-base">Generic Name</Label>
                      <VoiceInputField
                        id="generic-name"
                        value={genericName}
                        onChange={setGenericName}
                        placeholder="Generic drug name"
                        className="text-base py-2"
                        data-testid="input-generic-name"
                      />
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label htmlFor="dosage" className="text-base">Dosage</Label>
                        <VoiceInputField
                          id="dosage"
                          value={dosage}
                          onChange={setDosage}
                          placeholder="e.g., 10mg"
                          className="text-base py-2"
                          data-testid="input-dosage"
                        />
                      </div>
                      <div>
                        <Label htmlFor="quantity" className="text-base">Quantity</Label>
                        <VoiceInputField
                          id="quantity"
                          value={quantity}
                          onChange={setQuantity}
                          placeholder="e.g., 30 pills"
                          className="text-base py-2"
                          data-testid="input-quantity"
                        />
                      </div>
                      <div>
                        <Label htmlFor="frequency" className="text-base">Frequency</Label>
                        <VoiceInputField
                          id="frequency"
                          value={frequency}
                          onChange={setFrequency}
                          placeholder="e.g., Twice daily"
                          className="text-base py-2"
                          data-testid="input-frequency"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="prescribed-for" className="text-base">Prescribed For</Label>
                        <VoiceInputField
                          id="prescribed-for"
                          value={prescribedFor}
                          onChange={setPrescribedFor}
                          placeholder="What condition this treats"
                          className="text-base py-2"
                          data-testid="input-prescribed-for"
                        />
                      </div>
                      <div>
                        <Label htmlFor="manufacturer" className="text-base">Manufacturer</Label>
                        <VoiceInputField
                          id="manufacturer"
                          value={manufacturer}
                          onChange={setManufacturer}
                          placeholder="Drug manufacturer"
                          className="text-base py-2"
                          data-testid="input-manufacturer"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="instructions" className="text-base">Instructions</Label>
                      <VoiceInputField
                        id="instructions"
                        type="textarea"
                        value={instructions}
                        onChange={setInstructions}
                        placeholder="Usage instructions and warnings"
                        className="text-base min-h-[80px]"
                        data-testid="textarea-instructions"
                      />
                    </div>
                  </div>
                </div>

                {/* Doctor Information */}
                <div className="space-y-4">
                  <h4 className="font-medium text-base border-b border-border pb-1">Doctor Information</h4>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="doctor-name" className="text-base">Doctor Name</Label>
                      <VoiceInputField
                        id="doctor-name"
                        value={doctorName}
                        onChange={setDoctorName}
                        placeholder="Prescribing doctor's full name"
                        className="text-base py-2"
                        data-testid="input-doctor-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="doctor-phone" className="text-base">Doctor Phone</Label>
                      <VoiceInputField
                        id="doctor-phone"
                        value={doctorPhone}
                        onChange={setDoctorPhone}
                        placeholder="Doctor's phone number"
                        className="text-base py-2"
                        data-testid="input-doctor-phone"
                      />
                    </div>
                  </div>
                </div>

                {/* Pharmacy Information */}
                <div className="space-y-4">
                  <h4 className="font-medium text-base border-b border-border pb-1">Pharmacy Information</h4>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="pharmacy-name" className="text-base">Pharmacy Name</Label>
                      <VoiceInputField
                        id="pharmacy-name"
                        value={pharmacyName}
                        onChange={setPharmacyName}
                        placeholder="Pharmacy name"
                        className="text-base py-2"
                        data-testid="input-pharmacy-name"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="pharmacy-phone" className="text-base">Pharmacy Phone</Label>
                        <VoiceInputField
                          id="pharmacy-phone"
                          value={pharmacyPhone}
                          onChange={setPharmacyPhone}
                          placeholder="Pharmacy phone number"
                          className="text-base py-2"
                          data-testid="input-pharmacy-phone"
                        />
                      </div>
                      <div>
                        <Label htmlFor="rx-number" className="text-base">RX Number</Label>
                        <VoiceInputField
                          id="rx-number"
                          value={prescriptionNumber}
                          onChange={setPrescriptionNumber}
                          placeholder="Prescription number"
                          className="text-base py-2"
                          data-testid="input-rx-number"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="pharmacy-address" className="text-base">Pharmacy Address</Label>
                      <VoiceInputField
                        id="pharmacy-address"
                        value={pharmacyAddress}
                        onChange={setPharmacyAddress}
                        placeholder="Pharmacy address"
                        className="text-base py-2"
                        data-testid="input-pharmacy-address"
                      />
                    </div>
                  </div>
                </div>

                {/* Prescription Details */}
                <div className="space-y-4">
                  <h4 className="font-medium text-base border-b border-border pb-1">Prescription Details</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="date-issued" className="text-base">Date Issued</Label>
                      <VoiceInputField
                        id="date-issued"
                        value={dateIssued}
                        onChange={setDateIssued}
                        placeholder="Date prescribed"
                        className="text-base py-2"
                        data-testid="input-date-issued"
                      />
                    </div>
                    <div>
                      <Label htmlFor="date-filled" className="text-base">Date Filled</Label>
                      <VoiceInputField
                        id="date-filled"
                        value={dateFilled}
                        onChange={setDateFilled}
                        placeholder="Date filled"
                        className="text-base py-2"
                        data-testid="input-date-filled"
                      />
                    </div>
                    <div>
                      <Label htmlFor="expiration-date" className="text-base">Expiration Date</Label>
                      <VoiceInputField
                        id="expiration-date"
                        value={expirationDate}
                        onChange={setExpirationDate}
                        placeholder="Medication expiration"
                        className="text-base py-2"
                        data-testid="input-expiration-date"
                      />
                    </div>
                    <div>
                      <Label htmlFor="refills-remaining" className="text-base">Refills Remaining</Label>
                      <VoiceInputField
                        id="refills-remaining"
                        value={refillsRemaining}
                        onChange={setRefillsRemaining}
                        placeholder="Number of refills left"
                        className="text-base py-2"
                        data-testid="input-refills-remaining"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="warnings" className="text-base">Warnings & Special Instructions</Label>
                    <VoiceInputField
                      id="warnings"
                      type="textarea"
                      value={warnings}
                      onChange={setWarnings}
                      placeholder="Any warning labels or special instructions"
                      className="text-base min-h-[60px]"
                      data-testid="textarea-warnings"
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