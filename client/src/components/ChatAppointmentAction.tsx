import { Button } from '@/components/ui/button';
import { Calendar, CalendarPlus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatAppointmentActionProps {
  onScheduleClick: () => void;
  className?: string;
}

export function ChatAppointmentAction({ onScheduleClick, className }: ChatAppointmentActionProps) {
  return (
    <div className={cn("mt-3 p-4 bg-primary/5 border border-primary/20 rounded-lg", className)}>
      <div className="flex items-start space-x-3">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
          <Calendar className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-lg font-semibold text-foreground mb-2">Schedule an Appointment</h4>
          <p className="text-base text-muted-foreground mb-4">
            I can help you schedule an appointment with your healthcare provider. 
            Click below to open the appointment scheduling form.
          </p>
          <Button
            onClick={onScheduleClick}
            className="touch-target bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 text-base font-medium"
            data-testid="button-chat-schedule-appointment"
          >
            <CalendarPlus className="h-4 w-4 mr-2" />
            Open Scheduling Form
          </Button>
        </div>
      </div>
    </div>
  );
}