import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { VoiceInput } from '@/components/ui/voice-input';
import { useToast } from '@/hooks/use-toast';
import { usePatientAppointments } from '@/hooks/usePatients';
import { Calendar, Clock, MapPin, User, Phone, FileText, X } from 'lucide-react';
import { insertAppointmentSchema, type InsertAppointment } from '@shared/schema';
import { cn } from '@/lib/utils';

interface ScheduleAppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
}

export function ScheduleAppointmentModal({ 
  isOpen, 
  onClose, 
  patientId 
}: ScheduleAppointmentModalProps) {
  const { toast } = useToast();
  const { addAppointment, isAddingAppointment } = usePatientAppointments(patientId);
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [providerName, setProviderName] = useState('');
  const [providerType, setProviderType] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [duration, setDuration] = useState('60');
  const [location, setLocation] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [notes, setNotes] = useState('');

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setTitle('');
      setDescription('');
      setProviderName('');
      setProviderType('');
      setAppointmentDate('');
      setAppointmentTime('');
      setDuration('60');
      setLocation('');
      setPhoneNumber('');
      setNotes('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      toast({
        title: "Required Field",
        description: "Please enter an appointment title.",
        variant: "destructive",
      });
      return;
    }

    if (!appointmentDate || !appointmentTime) {
      toast({
        title: "Required Fields",
        description: "Please enter both date and time for your appointment.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Combine date and time into a single datetime
      const combinedDateTime = new Date(`${appointmentDate}T${appointmentTime}`);
      
      const appointmentData: Omit<InsertAppointment, 'patientId'> = {
        title: title.trim(),
        description: description.trim() || undefined,
        providerName: providerName.trim() || undefined,
        providerType: providerType.trim() || undefined,
        appointmentDate: combinedDateTime,
        duration: parseInt(duration) || 60,
        location: location.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      // Validate with schema
      insertAppointmentSchema.parse({ ...appointmentData, patientId });
      
      addAppointment(appointmentData);
      
      toast({
        title: "Appointment Scheduled",
        description: `Your ${title} appointment has been scheduled successfully.`,
      });
      
      onClose();
    } catch (error) {
      console.error('Error scheduling appointment:', error);
      toast({
        title: "Scheduling Error",
        description: "Unable to schedule appointment. Please check your information and try again.",
        variant: "destructive",
      });
    }
  };

  // Get minimum date (today) for date input
  const today = new Date().toISOString().split('T')[0];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader className="space-y-3">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-semibold text-foreground flex items-center gap-3">
              <Calendar className="h-6 w-6 text-primary" />
              Schedule Doctor Visit
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 hover:bg-muted"
              data-testid="button-close-modal"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription className="text-base text-muted-foreground">
            Schedule an appointment with your healthcare provider. Use your voice or type to fill in the details.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-6">
          {/* Appointment Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-base font-medium text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Appointment Type *
            </Label>
            <VoiceInput
              id="title"
              value={title}
              onChange={setTitle}
              placeholder="e.g., Annual Check-up, Blood Test, Cardiology Visit..."
              className="text-base"
              data-testid="input-appointment-title"
            />
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date" className="text-base font-medium text-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Date *
              </Label>
              <input
                type="date"
                id="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                min={today}
                className={cn(
                  "flex h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-base",
                  "ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium",
                  "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2",
                  "focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                )}
                data-testid="input-appointment-date"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="time" className="text-base font-medium text-foreground flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Time *
              </Label>
              <input
                type="time"
                id="time"
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
                className={cn(
                  "flex h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-base",
                  "ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium",
                  "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2",
                  "focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                )}
                data-testid="input-appointment-time"
              />
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label htmlFor="duration" className="text-base font-medium text-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Duration (minutes)
            </Label>
            <VoiceInput
              id="duration"
              value={duration}
              onChange={setDuration}
              placeholder="60"
              className="text-base"
              data-testid="input-appointment-duration"
            />
          </div>

          {/* Provider Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="provider-name" className="text-base font-medium text-foreground flex items-center gap-2">
                <User className="h-4 w-4" />
                Doctor/Provider Name
              </Label>
              <VoiceInput
                id="provider-name"
                value={providerName}
                onChange={setProviderName}
                placeholder="Dr. Smith"
                className="text-base"
                data-testid="input-provider-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="provider-type" className="text-base font-medium text-foreground flex items-center gap-2">
                <User className="h-4 w-4" />
                Specialty
              </Label>
              <VoiceInput
                id="provider-type"
                value={providerType}
                onChange={setProviderType}
                placeholder="Family Medicine, Cardiology, etc."
                className="text-base"
                data-testid="input-provider-type"
              />
            </div>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="location" className="text-base font-medium text-foreground flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Location
            </Label>
            <VoiceInput
              id="location"
              value={location}
              onChange={setLocation}
              placeholder="123 Main St, City Medical Center, Room 205..."
              className="text-base"
              data-testid="input-appointment-location"
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-base font-medium text-foreground flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Phone Number
            </Label>
            <VoiceInput
              id="phone"
              value={phoneNumber}
              onChange={setPhoneNumber}
              placeholder="(555) 123-4567"
              className="text-base"
              data-testid="input-appointment-phone"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-base font-medium text-foreground">
              Purpose of Visit
            </Label>
            <VoiceInput
              id="description"
              value={description}
              onChange={setDescription}
              placeholder="Routine check-up, follow-up on medication, discuss symptoms..."
              multiline={true}
              rows={3}
              className="text-base"
              data-testid="input-appointment-description"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes" className="text-base font-medium text-foreground">
              Additional Notes
            </Label>
            <VoiceInput
              id="notes"
              value={notes}
              onChange={setNotes}
              placeholder="Insurance information, what to bring, special instructions..."
              multiline={true}
              rows={3}
              className="text-base"
              data-testid="input-appointment-notes"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 touch-target py-3 text-base font-medium"
              data-testid="button-cancel-appointment"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isAddingAppointment}
              className="flex-1 touch-target bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-medium"
              data-testid="button-save-appointment"
            >
              {isAddingAppointment ? 'Scheduling...' : 'Schedule Appointment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}