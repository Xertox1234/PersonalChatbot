import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mic } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VoiceConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  command?: string;
  details?: {
    patient?: string;
    medication?: string;
    time?: string;
    action?: string;
  };
}

export function VoiceConfirmationModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  command, 
  details = {} 
}: VoiceConfirmationModalProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  const handleConfirm = async () => {
    setIsConfirming(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Error confirming action:', error);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="modal-voice-confirmation">
        <DialogHeader>
          <DialogTitle className="text-center">
            <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-4 voice-listening">
              <Mic className="h-8 w-8 text-accent-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">Voice Command Detected</h3>
            {command && (
              <p className="text-lg text-muted-foreground font-normal" data-testid="text-voice-command">
                "{command}"
              </p>
            )}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-accent/5 border border-accent rounded-lg p-4">
            <h4 className="text-lg font-semibold text-foreground mb-2">Please Confirm:</h4>
            <div className="space-y-2 text-base">
              {details.patient && (
                <p data-testid="text-confirm-patient">
                  <strong>Patient:</strong> {details.patient}
                </p>
              )}
              {details.medication && (
                <p data-testid="text-confirm-medication">
                  <strong>Medication:</strong> {details.medication}
                </p>
              )}
              {details.time && (
                <p data-testid="text-confirm-time">
                  <strong>Time:</strong> {details.time}
                </p>
              )}
              {details.action && (
                <p data-testid="text-confirm-action">
                  <strong>Action:</strong> {details.action}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex space-x-3">
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1 touch-target py-3 text-base font-medium"
              data-testid="button-cancel-voice-command"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={isConfirming}
              className="flex-1 touch-target bg-accent hover:bg-accent/90 text-accent-foreground py-3 text-base font-medium"
              data-testid="button-confirm-voice-command"
            >
              {isConfirming ? 'Confirming...' : '✓ Confirm'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
