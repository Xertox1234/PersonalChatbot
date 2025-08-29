import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { usePatients } from '@/hooks/usePatients';
import { useToast } from '@/hooks/use-toast';
import { Plus, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PatientSidebarProps {
  selectedPatientId?: string;
  onPatientSelect: (patientId: string) => void;
  className?: string;
}

export function PatientSidebar({ selectedPatientId, onPatientSelect, className }: PatientSidebarProps) {
  const { patients, isLoading, addPatient, isAddingPatient } = usePatients();
  const { toast } = useToast();

  if (isLoading) {
    return (
      <aside className={cn("w-80 bg-card border-r border-border shadow-sm", className)}>
        <div className="p-6">
          <h2 className="text-lg font-semibold text-foreground mb-6">Your Patients</h2>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-muted animate-pulse rounded-lg p-4 h-24"></div>
            ))}
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className={cn("w-80 bg-card border-r border-border shadow-sm", className)}>
      <div className="p-6">
        <h2 className="text-lg font-semibold text-foreground mb-6">Your Patients</h2>
        
        {patients.length === 0 ? (
          <div className="text-center py-8">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-base text-muted-foreground mb-4">No patients added yet</p>
            <Button
              onClick={() => {
                // In a real app, this would open a patient search/invitation modal
                toast({
                  title: "Add Patient",
                  description: "Patient invitation feature coming soon.",
                });
              }}
              className="w-full touch-target"
              data-testid="button-add-first-patient"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Patient
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {patients.map((relationship) => {
              const patient = relationship.patient;
              const isSelected = selectedPatientId === patient.id;
              
              // Calculate medication status (mock for now)
              const medicationsDue = Math.floor(Math.random() * 3);
              const nextMedication = "Metformin";
              const nextTime = "2 hours";

              return (
                <div
                  key={patient.id}
                  onClick={() => onPatientSelect(patient.id)}
                  className={cn(
                    "rounded-lg p-4 cursor-pointer transition-colors border",
                    isSelected 
                      ? "bg-primary/5 border-primary border-2" 
                      : "bg-card border-border hover:bg-muted/50"
                  )}
                  data-testid={`card-patient-${patient.id}`}
                >
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={patient.profileImageUrl || undefined} alt={`${patient.firstName} ${patient.lastName}`} />
                      <AvatarFallback className="text-base font-medium">
                        {patient.firstName?.[0]}{patient.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h3 className="font-medium text-base text-foreground" data-testid={`text-patient-name-${patient.id}`}>
                        {patient.firstName} {patient.lastName}
                      </h3>
                      <p className="text-sm text-muted-foreground" data-testid={`text-patient-relationship-${patient.id}`}>
                        {relationship.relationshipType === 'family' ? 'Family' : 'Professional'} • {medicationsDue} medications due
                      </p>
                    </div>
                  </div>
                  {medicationsDue > 0 && (
                    <div className="mt-3 flex items-center space-x-2">
                      <div className="w-2 h-2 bg-accent rounded-full"></div>
                      <span className="text-sm text-accent font-medium" data-testid={`text-next-medication-${patient.id}`}>
                        Next: {nextMedication} in {nextTime}
                      </span>
                    </div>
                  )}
                  {medicationsDue === 0 && (
                    <div className="mt-3 flex items-center space-x-2">
                      <div className="w-2 h-2 bg-muted rounded-full"></div>
                      <span className="text-sm text-muted-foreground">All medications taken today</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        
        {patients.length > 0 && (
          <Button
            onClick={() => {
              // In a real app, this would open a patient invitation modal
              toast({
                title: "Add Patient",
                description: "Patient invitation feature coming soon.",
              });
            }}
            disabled={isAddingPatient}
            className="w-full mt-6 touch-target bg-secondary hover:bg-secondary/90 text-secondary-foreground"
            data-testid="button-add-patient"
          >
            <Plus className="h-4 w-4 mr-2" />
            {isAddingPatient ? 'Adding...' : 'Add New Patient'}
          </Button>
        )}
      </div>
    </aside>
  );
}
