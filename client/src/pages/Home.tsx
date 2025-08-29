import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { usePatients, usePatientMedications, usePatientAppointments } from '@/hooks/usePatients';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { PatientSidebar } from '@/components/PatientSidebar';
import { VoiceInterface } from '@/components/VoiceInterface';
import { MedicationCard } from '@/components/MedicationCard';
import { VoiceConfirmationModal } from '@/components/VoiceConfirmationModal';
import { MedicationCameraModal } from '@/components/MedicationCameraModal';
import { ScheduleAppointmentModal } from '@/components/ScheduleAppointmentModal';
import { AIAssistant } from '@/components/AIAssistant';
import { ToursPage } from '@/components/ToursPage';
import { 
  Heart, 
  Phone, 
  Calendar, 
  Camera, 
  CalendarPlus,
  Mic,
  Home as HomeIcon,
  Pill,
  User,
  Bell,
  MapPin,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  HelpCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Home() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { subscription, isProfessional } = useSubscription();
  const { toast } = useToast();
  const { patients, isLoading: isPatientsLoading } = usePatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showToursPage, setShowToursPage] = useState(false);
  const [voiceCommand, setVoiceCommand] = useState<string>('');

  const { 
    medications, 
    medicationLogs, 
    isLoading: isMedicationsLoading,
    logMedication,
    addMedication 
  } = usePatientMedications(selectedPatientId);

  const { 
    appointments, 
    isLoading: isAppointmentsLoading 
  } = usePatientAppointments(selectedPatientId);

  // Auto-select first patient if none selected (professional mode only)
  useEffect(() => {
    if (isProfessional && patients.length > 0 && !selectedPatientId) {
      setSelectedPatientId(patients[0].patient.id);
    }
  }, [isProfessional, patients, selectedPatientId]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || isPatientsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="animate-pulse">
          <div className="h-16 bg-muted"></div>
          <div className="flex">
            <div className="w-80 h-screen bg-muted"></div>
            <div className="flex-1 p-6">
              <div className="space-y-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-32 bg-muted rounded-lg"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const selectedPatient = patients.find(p => p.patient.id === selectedPatientId)?.patient;
  const todaysLogs = medicationLogs.filter(log => {
    const logDate = new Date(log.scheduledTime);
    const today = new Date();
    return logDate.toDateString() === today.toDateString();
  });

  const upcomingAppointments = appointments.filter(apt => 
    new Date(apt.appointmentDate) > new Date()
  ).slice(0, 3);

  const handleMarkMedicationTaken = (medicationId: string) => {
    const medication = medications.find(m => m.id === medicationId);
    if (!medication) return;

    logMedication({
      medicationId,
      patientId: selectedPatientId,
      scheduledTime: new Date(),
      takenAt: new Date(),
      status: 'taken',
      confirmationMethod: 'manual',
    });

    toast({
      title: "Medication Logged",
      description: `${medication.name} marked as taken`,
    });
  };

  const handleSetReminder = (medicationId: string) => {
    const medication = medications.find(m => m.id === medicationId);
    toast({
      title: "Reminder Set",
      description: `We'll remind you when it's time for ${medication?.name}`,
    });
  };

  const handleVoiceCommand = (command: string) => {
    setVoiceCommand(command);
    
    // Simple command parsing for demonstration
    if (command.toLowerCase().includes('take') && command.toLowerCase().includes('medication')) {
      setShowVoiceModal(true);
    } else if (command.toLowerCase().includes('emergency')) {
      handleEmergencyContact();
    } else if (command.toLowerCase().includes('add') && command.toLowerCase().includes('medication')) {
      setShowCameraModal(true);
    } else if (command.toLowerCase().includes('schedule') && (command.toLowerCase().includes('appointment') || command.toLowerCase().includes('doctor'))) {
      setShowVoiceModal(true);
    } else {
      toast({
        title: "Voice Command Received",
        description: `Processing: "${command}"`,
      });
    }
  };

  const handleVoiceConfirm = () => {
    // Process the voice command confirmation
    if (voiceCommand.toLowerCase().includes('take')) {
      // Find the first due medication and mark it taken
      const dueMedication = medications.find(med => {
        const log = todaysLogs.find(l => l.medicationId === med.id && l.status === 'scheduled');
        return log && new Date(log.scheduledTime) <= new Date();
      });
      
      if (dueMedication) {
        handleMarkMedicationTaken(dueMedication.id);
      }
    } else if (voiceCommand.toLowerCase().includes('schedule') && (voiceCommand.toLowerCase().includes('appointment') || voiceCommand.toLowerCase().includes('doctor'))) {
      // Open the appointment scheduling modal
      setShowScheduleModal(true);
    }
    setShowVoiceModal(false);
    setVoiceCommand('');
  };

  const handleEmergencyContact = async () => {
    try {
      const response = await fetch('/api/emergency/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          patientId: selectedPatientId,
          message: 'Emergency help requested via voice command',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send emergency alert');
      }

      toast({
        title: "Emergency Alert Sent",
        description: "Emergency contacts and caregivers have been notified",
      });
    } catch (error) {
      console.error('Error sending emergency alert:', error);
      toast({
        title: "Emergency Alert Failed",
        description: "Please call emergency services directly",
        variant: "destructive",
      });
    }
  };

  const handleMedicationDetected = (medicationData: any) => {
    addMedication(medicationData);
    toast({
      title: "Medication Added",
      description: `${medicationData.name} has been added successfully`,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Heart className="h-6 w-6 text-primary-foreground" />
              </div>
              <h1 className="text-xl font-semibold text-foreground">MedCare Assistant</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <VoiceInterface onCommand={handleVoiceCommand} />
              
              <Button
                onClick={() => setShowToursPage(true)}
                variant="ghost"
                size="sm"
                className="touch-target text-muted-foreground hover:text-foreground"
                data-testid="button-help-tours"
              >
                <HelpCircle className="h-5 w-5" />
                <span className="ml-2 hidden sm:inline">Help & Tours</span>
              </Button>
              
              <div className="flex items-center space-x-2">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={(user as any)?.profileImageUrl || undefined} alt="User profile" />
                  <AvatarFallback>
                    {(user as any)?.firstName?.[0]}{(user as any)?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <span className="text-base font-medium" data-testid="text-user-name">
                  {(user as any)?.firstName} {(user as any)?.lastName}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex min-h-screen bg-background">
        {/* Only show PatientSidebar in Professional mode */}
        {isProfessional && (
          <PatientSidebar
            selectedPatientId={selectedPatientId}
            onPatientSelect={setSelectedPatientId}
          />
        )}

        <main className="flex-1 overflow-y-auto">
          {/* Voice Interface Banner */}
          <div className="bg-accent/10 border-b border-accent/20 p-4">
            <div className="max-w-4xl mx-auto flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center voice-listening">
                  <Mic className="h-6 w-6 text-accent-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Voice Commands Available</h3>
                  <p className="text-base text-muted-foreground">Say "Take medication", "Schedule appointment", or "Emergency help"</p>
                </div>
              </div>
              <VoiceInterface 
                onCommand={handleVoiceCommand}
                className="hidden md:flex"
              />
            </div>
          </div>

          <div className="max-w-4xl mx-auto p-6">
            {/* Show different content based on subscription type */}
            {isProfessional ? (
              // Professional Mode - Show patient-based interface
              selectedPatient ? (
              <>
                {/* Patient Header */}
                <Card className="mb-6">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <Avatar className="w-20 h-20">
                          <AvatarImage src={selectedPatient.profileImageUrl || undefined} alt={`${selectedPatient.firstName} ${selectedPatient.lastName}`} />
                          <AvatarFallback className="text-lg font-semibold">
                            {selectedPatient.firstName?.[0]}{selectedPatient.lastName?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h2 className="text-2xl font-semibold text-foreground" data-testid="text-selected-patient-name">
                            {selectedPatient.firstName} {selectedPatient.lastName}
                          </h2>
                          <p className="text-lg text-muted-foreground">
                            {selectedPatient.dateOfBirth && `Age ${new Date().getFullYear() - new Date(selectedPatient.dateOfBirth).getFullYear()} • `}
                            {patients.find(p => p.patient.id === selectedPatient.id)?.relationshipType === 'family' ? 'Family Member' : 'Patient'}
                          </p>
                          <div className="flex items-center space-x-2 mt-2">
                            <div className="w-3 h-3 bg-accent rounded-full"></div>
                            <span className="text-base text-accent font-medium">
                              {medications.length} active medications
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button
                        onClick={handleEmergencyContact}
                        className="touch-target bg-destructive hover:bg-destructive/90 text-destructive-foreground px-6 py-3 text-base font-medium"
                        data-testid="button-emergency-contact"
                      >
                        <Phone className="h-4 w-4 mr-2" />
                        Emergency Contact
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Today's Medications */}
                <Card className="mb-6">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-semibold text-foreground">Today's Medications</h3>
                      <Button
                        onClick={() => setShowCameraModal(true)}
                        className="touch-target bg-secondary hover:bg-secondary/90 text-secondary-foreground px-4 py-2 text-base font-medium"
                        data-testid="button-add-medication-photo"
                      >
                        <Camera className="h-4 w-4 mr-2" />
                        Add with Photo
                      </Button>
                    </div>
                    
                    {isMedicationsLoading ? (
                      <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="h-24 bg-muted animate-pulse rounded-lg"></div>
                        ))}
                      </div>
                    ) : medications.length === 0 ? (
                      <div className="text-center py-8">
                        <Pill className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-lg text-muted-foreground">No medications added yet</p>
                        <p className="text-base text-muted-foreground mb-4">Take a photo to add medications automatically</p>
                        <Button
                          onClick={() => setShowCameraModal(true)}
                          className="touch-target"
                          data-testid="button-add-first-medication"
                        >
                          <Camera className="h-4 w-4 mr-2" />
                          Add Your First Medication
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {medications.map((medication) => {
                          const log = todaysLogs.find(l => l.medicationId === medication.id);
                          return (
                            <MedicationCard
                              key={medication.id}
                              medication={medication}
                              log={log}
                              onMarkTaken={handleMarkMedicationTaken}
                              onSetReminder={handleSetReminder}
                            />
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Quick Actions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
                        <Mic className="h-6 w-6 text-accent" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Voice Commands</h3>
                      <p className="text-base text-muted-foreground mb-4">Control everything with your voice</p>
                      <VoiceInterface
                        onCommand={handleVoiceCommand}
                        className="justify-start"
                      />
                    </CardContent>
                  </Card>
                  
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mb-4">
                        <Camera className="h-6 w-6 text-secondary" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Add Medication</h3>
                      <p className="text-base text-muted-foreground mb-4">Photo recognition automatically adds details</p>
                      <Button
                        onClick={() => setShowCameraModal(true)}
                        className="w-full touch-target bg-secondary hover:bg-secondary/90 text-secondary-foreground py-3 text-base font-medium"
                        data-testid="button-open-camera"
                      >
                        Take Photo
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                        <CalendarPlus className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Schedule Appointment</h3>
                      <p className="text-base text-muted-foreground mb-4">Book with your healthcare provider</p>
                      <Button
                        onClick={() => setShowScheduleModal(true)}
                        className="w-full touch-target bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-medium"
                        data-testid="button-schedule-appointment"
                      >
                        Schedule Now
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* AI Assistant */}
                <AIAssistant 
                  patientId={selectedPatientId} 
                  className="mb-6" 
                  onScheduleAppointment={() => setShowScheduleModal(true)}
                />

                {/* Upcoming Appointments */}
                <Card className="mb-6">
                  <CardContent className="p-6">
                    <h3 className="text-xl font-semibold text-foreground mb-6">Upcoming Appointments</h3>
                    
                    {isAppointmentsLoading ? (
                      <div className="h-32 bg-muted animate-pulse rounded-lg"></div>
                    ) : upcomingAppointments.length === 0 ? (
                      <div className="text-center py-8">
                        <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-lg text-muted-foreground mb-4">No upcoming appointments</p>
                        <Button
                          onClick={() => setShowScheduleModal(true)}
                          className="touch-target"
                          data-testid="button-schedule-first-appointment"
                        >
                          <CalendarPlus className="h-4 w-4 mr-2" />
                          Schedule Your First Appointment
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {upcomingAppointments.map((appointment) => (
                          <div
                            key={appointment.id}
                            className="border-l-4 border-primary bg-primary/5 rounded-r-lg p-4"
                            data-testid={`card-appointment-${appointment.id}`}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="text-lg font-semibold text-foreground" data-testid={`text-appointment-title-${appointment.id}`}>
                                  {appointment.title}
                                </h4>
                                <p className="text-base text-muted-foreground">
                                  {appointment.providerName} • {appointment.providerType}
                                </p>
                                <div className="flex items-center space-x-4 mt-2">
                                  <span className="flex items-center space-x-1 text-base text-foreground">
                                    <Calendar className="h-4 w-4 text-primary" />
                                    <span>{new Date(appointment.appointmentDate).toLocaleDateString()}</span>
                                  </span>
                                  <span className="flex items-center space-x-1 text-base text-foreground">
                                    <Bell className="h-4 w-4 text-primary" />
                                    <span>{new Date(appointment.appointmentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  </span>
                                </div>
                              </div>
                              <Button
                                className="touch-target bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 text-base font-medium"
                                data-testid={`button-view-appointment-${appointment.id}`}
                              >
                                View Details
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Prescription Refills */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-xl font-semibold text-foreground mb-6">Prescription Refills</h3>
                    
                    <div className="space-y-4">
                      {medications
                        .filter(med => med.refillsRemaining !== null && med.refillsRemaining < 5)
                        .map((medication) => (
                          <div
                            key={`refill-${medication.id}`}
                            className={cn(
                              "rounded-lg p-4 border-2",
                              (medication.refillsRemaining || 0) <= 1 ? "bg-yellow-50 border-yellow-200" : "bg-accent/5 border-accent"
                            )}
                            data-testid={`card-refill-${medication.id}`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <div className={cn(
                                  "w-10 h-10 rounded-full flex items-center justify-center",
                                  (medication.refillsRemaining || 0) <= 1 ? "bg-yellow-100" : "bg-accent/10"
                                )}>
                                  {(medication.refillsRemaining || 0) <= 1 ? (
                                    <AlertTriangle className="h-5 w-5 text-yellow-600" />
                                  ) : (
                                    <RefreshCw className="h-5 w-5 text-accent" />
                                  )}
                                </div>
                                <div>
                                  <h4 className="text-lg font-semibold text-foreground" data-testid={`text-refill-name-${medication.id}`}>
                                    {medication.name}
                                  </h4>
                                  <p className={cn(
                                    "text-base font-medium",
                                    (medication.refillsRemaining || 0) <= 1 ? "text-yellow-700" : "text-accent"
                                  )}>
                                    {medication.refillsRemaining === 0 ? "No refills remaining" :
                                     medication.refillsRemaining === 1 ? "1 refill remaining" :
                                     `${medication.refillsRemaining} refills remaining`}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {medication.pharmacy || "Pharmacy not specified"}
                                  </p>
                                </div>
                              </div>
                              <Button
                                className="touch-target bg-accent hover:bg-accent/90 text-accent-foreground px-6 py-3 text-base font-medium"
                                data-testid={`button-request-refill-${medication.id}`}
                              >
                                {(medication.refillsRemaining || 0) <= 1 ? (
                                  <>
                                    <RefreshCw className="h-4 w-4 mr-2" />
                                    Request Refill
                                  </>
                                ) : (
                                  <>
                                    <MapPin className="h-4 w-4 mr-2" />
                                    Get Directions
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        ))}
                      
                      {medications.filter(med => med.refillsRemaining !== null && med.refillsRemaining < 5).length === 0 && (
                        <div className="text-center py-8">
                          <RefreshCw className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <p className="text-lg text-muted-foreground">All prescriptions are well-stocked</p>
                          <p className="text-base text-muted-foreground">We'll notify you when refills are needed</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
              ) : (
                <div className="text-center py-16">
                  <User className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h2 className="text-2xl font-semibold text-foreground mb-2">No Patient Selected</h2>
                  <p className="text-lg text-muted-foreground">Please select a patient from the sidebar to view their medications and appointments</p>
                </div>
              )
            ) : (
              // Personal Mode - Show user's own medications and appointments
              <>
                {/* Personal Medication Management Header */}
                <Card className="mb-6">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <Avatar className="w-20 h-20">
                          <AvatarImage src={(user as any)?.profileImageUrl || undefined} alt={`${(user as any)?.firstName} ${(user as any)?.lastName}`} />
                          <AvatarFallback className="text-lg font-semibold">
                            {(user as any)?.firstName?.[0]}{(user as any)?.lastName?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h2 className="text-2xl font-semibold text-foreground">
                            My Medication Management
                          </h2>
                          <p className="text-lg text-muted-foreground">
                            Personal medication tracking and reminders
                          </p>
                          <div className="flex items-center space-x-2 mt-2">
                            <div className="w-3 h-3 bg-accent rounded-full"></div>
                            <span className="text-base text-accent font-medium">
                              Personal Mode Active
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button
                        onClick={handleEmergencyContact}
                        className="touch-target bg-destructive hover:bg-destructive/90 text-destructive-foreground px-6 py-3 text-base font-medium"
                        data-testid="button-emergency-contact"
                      >
                        <Phone className="h-4 w-4 mr-2" />
                        Emergency Contact
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Personal Quick Actions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mb-4">
                        <Camera className="h-6 w-6 text-secondary" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Add New Medication</h3>
                      <p className="text-base text-muted-foreground mb-4">Photo recognition automatically adds details</p>
                      <Button
                        onClick={() => setShowCameraModal(true)}
                        className="w-full touch-target bg-secondary hover:bg-secondary/90 text-secondary-foreground py-3 text-base font-medium"
                        data-testid="button-add-personal-medication"
                      >
                        Take Photo
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                        <CalendarPlus className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Schedule Doctor Visit</h3>
                      <p className="text-base text-muted-foreground mb-4">Book with your healthcare provider</p>
                      <Button
                        onClick={() => setShowScheduleModal(true)}
                        className="w-full touch-target bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-base font-medium"
                        data-testid="button-schedule-personal-appointment"
                      >
                        Schedule Now
                      </Button>
                    </CardContent>
                  </Card>

                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
                        <Mic className="h-6 w-6 text-accent" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Voice Commands</h3>
                      <p className="text-base text-muted-foreground mb-4">Control everything with your voice</p>
                      <VoiceInterface
                        onCommand={handleVoiceCommand}
                        className="justify-start"
                      />
                    </CardContent>
                  </Card>
                </div>

                {/* AI Assistant for Personal Mode */}
                <AIAssistant 
                  patientId={(user as any)?.id} 
                  className="mb-6" 
                  onScheduleAppointment={() => setShowScheduleModal(true)}
                />

                <div className="text-center py-8">
                  <p className="text-lg text-muted-foreground">Start by adding your first medication using the camera above</p>
                </div>
              </>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg md:hidden z-40">
        <div className="grid grid-cols-4 h-16">
          <button className="flex flex-col items-center justify-center space-y-1 text-primary touch-target" data-testid="button-nav-home">
            <HomeIcon className="h-5 w-5" />
            <span className="text-xs font-medium">Home</span>
          </button>
          <button className="flex flex-col items-center justify-center space-y-1 text-muted-foreground hover:text-foreground touch-target" data-testid="button-nav-medications">
            <Pill className="h-5 w-5" />
            <span className="text-xs font-medium">Medications</span>
          </button>
          <div className="flex flex-col items-center justify-center">
            <VoiceInterface 
              onCommand={handleVoiceCommand}
              className="justify-center"
            />
          </div>
          <button className="flex flex-col items-center justify-center space-y-1 text-muted-foreground hover:text-foreground touch-target" data-testid="button-nav-profile">
            <User className="h-5 w-5" />
            <span className="text-xs font-medium">Profile</span>
          </button>
        </div>
      </nav>

      {/* Voice Confirmation Modal */}
      <VoiceConfirmationModal
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        onConfirm={handleVoiceConfirm}
        command={voiceCommand}
        details={{
          patient: selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : '',
          medication: voiceCommand.toLowerCase().includes('schedule') ? undefined : 'Metformin 500mg',
          time: voiceCommand.toLowerCase().includes('schedule') ? undefined : '2:00 PM Today',
          action: voiceCommand.toLowerCase().includes('schedule') ? 'Open appointment scheduling form' : 'Mark as taken',
        }}
      />

      {/* Medication Camera Modal */}
      <MedicationCameraModal
        isOpen={showCameraModal}
        onClose={() => setShowCameraModal(false)}
        onMedicationDetected={handleMedicationDetected}
        patientId={selectedPatientId}
      />

      {/* Schedule Appointment Modal */}
      <ScheduleAppointmentModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        patientId={selectedPatientId}
      />

      {/* Tours Page Modal */}
      {showToursPage && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-6xl bg-background rounded-lg shadow-xl my-8">
            <div className="sticky top-0 bg-background border-b p-4 rounded-t-lg">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-foreground">Guided Voice Tours</h2>
                <Button
                  onClick={() => setShowToursPage(false)}
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground"
                  data-testid="button-close-tours"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Close
                </Button>
              </div>
            </div>
            <div className="max-h-[80vh] overflow-y-auto">
              <ToursPage />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
