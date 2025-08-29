import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTours, useTourProgress } from '@/hooks/useTours';
import { TourManager } from './TourManager';
import { 
  Play, 
  Clock, 
  CheckCircle, 
  Circle, 
  Star,
  BookOpen,
  Stethoscope,
  Calendar,
  Mic,
  Users
} from 'lucide-react';
import { cn } from '@/lib/utils';

const categoryIcons = {
  getting_started: BookOpen,
  medications: Stethoscope,
  appointments: Calendar,
  voice_commands: Mic,
  professional: Users,
} as const;

const difficultyColors = {
  beginner: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  intermediate: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  advanced: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
} as const;

export function ToursPage() {
  const { tours, isLoading, error } = useTours();
  const { summary: progressSummary } = useTourProgress();
  const [selectedTourId, setSelectedTourId] = useState<string | null>(null);
  const [isTourOpen, setIsTourOpen] = useState(false);

  const handleStartTour = (tourId: string) => {
    setSelectedTourId(tourId);
    setIsTourOpen(true);
  };

  const handleCloseTour = () => {
    setIsTourOpen(false);
    setSelectedTourId(null);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <span className="ml-3 text-lg text-foreground">Loading tours...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-semibold text-foreground mb-2">Error Loading Tours</h3>
            <p className="text-base text-muted-foreground">
              Unable to load the guided tours. Please try again later.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-3">
          Guided Voice Tours
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Learn how to use MedCare Assistant with step-by-step voice guidance. 
          Each tour provides spoken instructions and highlights important features.
        </p>
        
        {progressSummary && (
          <div className="flex flex-wrap gap-4 mt-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-base text-foreground">
                {progressSummary.completed} Completed
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Play className="h-5 w-5 text-blue-600" />
              <span className="text-base text-foreground">
                {progressSummary.inProgress} In Progress
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <Circle className="h-5 w-5 text-muted-foreground" />
              <span className="text-base text-foreground">
                {progressSummary.available} Available
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tours.map((tour) => {
          const IconComponent = categoryIcons[tour.category as keyof typeof categoryIcons] || BookOpen;
          const isRecommended = tour.category === 'getting_started';
          
          return (
            <Card 
              key={tour.id} 
              className={cn(
                "relative transition-all duration-200 hover:shadow-lg",
                isRecommended && "ring-2 ring-primary/20"
              )}
            >
              {isRecommended && (
                <Badge className="absolute -top-2 -right-2 bg-primary text-primary-foreground">
                  <Star className="h-3 w-3 mr-1" />
                  Recommended
                </Badge>
              )}
              
              <CardHeader className="pb-4">
                <div className="flex items-start space-x-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <IconComponent className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold text-foreground mb-1">
                      {tour.title}
                    </CardTitle>
                    <CardDescription className="text-base text-muted-foreground leading-relaxed">
                      {tour.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge 
                    variant="secondary" 
                    className={cn("text-sm", difficultyColors[tour.difficulty as keyof typeof difficultyColors])}
                  >
                    {tour.difficulty.charAt(0).toUpperCase() + tour.difficulty.slice(1)}
                  </Badge>
                  
                  <Badge variant="outline" className="text-sm">
                    <Clock className="h-3 w-3 mr-1" />
                    {Math.ceil((tour.estimatedDuration || 300) / 60)} min
                  </Badge>

                  <Badge variant="outline" className="text-sm">
                    {tour.steps.length} steps
                  </Badge>
                </div>

                <Button 
                  onClick={() => handleStartTour(tour.id)}
                  className="w-full touch-target bg-green-600 hover:bg-green-700 text-white"
                  data-testid={`button-start-tour-${tour.name}`}
                >
                  <Play className="h-4 w-4 mr-2" />
                  Start Tour
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {tours.length === 0 && (
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Tours Available</h3>
            <p className="text-base text-muted-foreground">
              Guided tours are being prepared for you. Please check back later.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Tour Manager Modal */}
      {selectedTourId && (
        <TourManager
          tourId={selectedTourId}
          isOpen={isTourOpen}
          onClose={handleCloseTour}
          autoStart={true}
        />
      )}
    </div>
  );
}