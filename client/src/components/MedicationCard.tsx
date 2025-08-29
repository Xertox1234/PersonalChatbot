import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Check, Bell, AlertTriangle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Medication, MedicationLog } from '@shared/schema';

interface MedicationCardProps {
  medication: Medication;
  log?: MedicationLog;
  onMarkTaken: (medicationId: string) => void;
  onSetReminder: (medicationId: string) => void;
  className?: string;
}

export function MedicationCard({ 
  medication, 
  log, 
  onMarkTaken, 
  onSetReminder, 
  className 
}: MedicationCardProps) {
  const isTaken = log?.status === 'taken';
  const isMissed = log?.status === 'missed';
  const isDue = log?.status === 'scheduled' && log?.scheduledTime && new Date(log.scheduledTime) <= new Date();
  const isUpcoming = log?.status === 'scheduled' && log?.scheduledTime && new Date(log.scheduledTime) > new Date();

  const getStatusColor = () => {
    if (isTaken) return 'bg-accent/5 border-accent';
    if (isMissed) return 'bg-destructive/5 border-destructive';
    if (isDue) return 'bg-yellow-50 border-yellow-200';
    return 'bg-card border-border';
  };

  const getTimeDisplay = () => {
    if (!log?.scheduledTime) return null;
    
    const scheduleTime = new Date(log.scheduledTime);
    const now = new Date();
    const diffHours = Math.abs(now.getTime() - scheduleTime.getTime()) / (1000 * 60 * 60);
    
    if (isTaken && log.takenAt) {
      return `✓ Taken at ${new Date(log.takenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    
    if (isDue) {
      return `Due now (${scheduleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    }
    
    if (isUpcoming) {
      if (diffHours < 3) {
        const diffMinutes = Math.round(diffHours * 60);
        return `Due in ${diffMinutes} minutes`;
      } else {
        return `Scheduled for ${scheduleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }
    }
    
    return scheduleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={cn(
      "rounded-lg p-4 border-2 transition-colors",
      getStatusColor(),
      className
    )} data-testid={`card-medication-${medication.id}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 flex-1">
          <Avatar className="w-15 h-15 rounded-lg">
            <AvatarImage 
              src={medication.imageUrl || undefined} 
              alt={`${medication.name} medication`}
              className="object-cover"
            />
            <AvatarFallback className="text-xs font-medium rounded-lg">
              {medication.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-1">
              <h4 className="text-lg font-semibold text-foreground" data-testid={`text-medication-name-${medication.id}`}>
                {medication.name}
              </h4>
              {isTaken && <Badge variant="secondary" className="text-xs">Taken</Badge>}
              {isMissed && <Badge variant="destructive" className="text-xs">Missed</Badge>}
              {isDue && <Badge variant="outline" className="text-xs border-yellow-400 text-yellow-700">Due Now</Badge>}
            </div>
            
            <p className="text-base text-muted-foreground" data-testid={`text-medication-dosage-${medication.id}`}>
              {medication.strength} • {medication.instructions || 'Take as prescribed'}
            </p>
            
            <p className={cn(
              "text-base font-medium",
              isTaken ? "text-muted-foreground" :
              isDue ? "text-yellow-700" :
              "text-accent"
            )} data-testid={`text-medication-time-${medication.id}`}>
              {getTimeDisplay()}
            </p>
          </div>
        </div>
        
        <div className="flex flex-col space-y-2">
          {(isDue || isUpcoming) && !isTaken && (
            <Button
              onClick={() => onMarkTaken(medication.id)}
              className="touch-target bg-accent hover:bg-accent/90 text-accent-foreground px-6 py-3 text-base font-medium"
              data-testid={`button-mark-taken-${medication.id}`}
            >
              <Check className="h-4 w-4 mr-2" />
              Mark Taken
            </Button>
          )}
          
          {isTaken && (
            <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center">
              <Check className="h-6 w-6 text-accent" />
            </div>
          )}
          
          {isUpcoming && (
            <Button
              onClick={() => onSetReminder(medication.id)}
              variant="outline"
              className="touch-target px-6 py-3 text-base font-medium"
              data-testid={`button-set-reminder-${medication.id}`}
            >
              <Bell className="h-4 w-4 mr-2" />
              Remind Me
            </Button>
          )}
          
          {isMissed && (
            <div className="w-12 h-12 bg-destructive/20 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
