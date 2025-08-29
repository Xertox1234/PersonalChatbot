import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { VoiceInput } from '@/components/ui/voice-input';
import { Heart, Users, CheckCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

interface OnboardingData {
  subscriptionType: 'personal' | 'professional' | '';
  patientCount: number;
  householdCount: number;
  firstName: string;
  lastName: string;
  experience: string;
}

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OnboardingData>({
    subscriptionType: '',
    patientCount: 1,
    householdCount: 1,
    firstName: '',
    lastName: '',
    experience: '',
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const completeOnboardingMutation = useMutation({
    mutationFn: async (onboardingData: OnboardingData) => {
      const result = await apiRequest('POST', '/api/onboarding/complete', onboardingData);
      return result.json();
    },
    onSuccess: () => {
      toast({
        title: "Welcome to MedCare Assistant!",
        description: "Your account has been set up successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      // Small delay to let user see the success message before redirecting
      setTimeout(() => {
        console.log('Attempting to redirect to home page...');
        window.location.href = '/';
      }, 1500);
    },
    onError: (error) => {
      toast({
        title: "Setup Error",
        description: "There was a problem setting up your account. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleNext = () => {
    if (step < 4) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleComplete = () => {
    completeOnboardingMutation.mutate(data);
  };

  const updateData = (updates: Partial<OnboardingData>) => {
    setData(prev => ({ ...prev, ...updates }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Heart className="h-8 w-8 text-blue-600 mr-2" />
            <h1 className="text-2xl font-bold text-gray-900">MedCare Assistant</h1>
          </div>
          <div className="flex justify-center space-x-2 mb-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-full ${
                  i <= step ? 'bg-blue-600' : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
          <CardTitle className="text-xl">
            {step === 1 && "Welcome! Let's get you started"}
            {step === 2 && "Choose your care mode"}
            {step === 3 && "Tell us about your needs"}
            {step === 4 && "Complete your setup"}
          </CardTitle>
          <CardDescription>
            Step {step} of 4 - Setting up your medication management experience
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {step === 1 && (
            <div className="text-center space-y-4">
              <p className="text-lg text-gray-700">
                MedCare Assistant helps seniors and caregivers manage medications safely with voice commands and AI assistance.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div className="text-center">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                  <h3 className="font-medium">Voice Commands</h3>
                  <p className="text-sm text-gray-600">Say "Take medication" or "Schedule appointment"</p>
                </div>
                <div className="text-center">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                  <h3 className="font-medium">AI Assistant</h3>
                  <p className="text-sm text-gray-600">Get medication advice and reminders</p>
                </div>
                <div className="text-center">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                  <h3 className="font-medium">Multi-Patient Support</h3>
                  <p className="text-sm text-gray-600">Manage care for family or clients</p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-center text-gray-700 mb-6">
                Choose the mode that best fits your situation:
              </p>
              
              <RadioGroup
                value={data.subscriptionType}
                onValueChange={(value) => updateData({ subscriptionType: value as 'personal' | 'professional' })}
              >
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
                    <RadioGroupItem value="personal" id="personal" />
                    <div className="flex-1">
                      <Label htmlFor="personal" className="flex items-center cursor-pointer">
                        <Heart className="h-5 w-5 text-pink-500 mr-3" />
                        <div>
                          <div className="font-medium">Personal Mode</div>
                          <div className="text-sm text-gray-600">Perfect for 1-2 seniors (husband/wife)</div>
                          <div className="text-sm font-medium text-green-600">$29.99/year</div>
                        </div>
                      </Label>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
                    <RadioGroupItem value="professional" id="professional" />
                    <div className="flex-1">
                      <Label htmlFor="professional" className="flex items-center cursor-pointer">
                        <Users className="h-5 w-5 text-blue-500 mr-3" />
                        <div>
                          <div className="font-medium">Professional Caregiver Mode</div>
                          <div className="text-sm text-gray-600">For caregivers managing multiple patients</div>
                          <div className="text-sm font-medium text-green-600">$4.99/month + $5.00 per household</div>
                        </div>
                      </Label>
                    </div>
                  </div>
                </div>
              </RadioGroup>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {data.subscriptionType === 'personal' && (
                <div>
                  <Label htmlFor="patientCount" className="text-base font-medium">
                    How many seniors will use this app?
                  </Label>
                  <RadioGroup
                    value={data.patientCount.toString()}
                    onValueChange={(value) => updateData({ patientCount: parseInt(value) })}
                    className="mt-3"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="1" id="one" />
                      <Label htmlFor="one">Just me (1 person)</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="2" id="two" />
                      <Label htmlFor="two">My spouse and I (2 people)</Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              {data.subscriptionType === 'professional' && (
                <div>
                  <Label htmlFor="householdCount" className="text-base font-medium">
                    How many households do you expect to manage initially?
                  </Label>
                  <VoiceInput
                    id="householdCount"
                    value={data.householdCount.toString()}
                    onChange={(value) => updateData({ householdCount: parseInt(value) || 1 })}
                    className="mt-2"
                    placeholder="Number of households (e.g., 'three' or '3')"
                    data-testid="input-householdCount"
                  />
                  <p className="text-sm text-gray-600 mt-1">
                    Each household can have up to 2 patients and costs $5.00/month
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <VoiceInput
                  id="experience"
                  label="Tell us about your experience with medication management (optional)"
                  showLabel={true}
                  value={data.experience}
                  onChange={(value) => updateData({ experience: value })}
                  placeholder="Any specific challenges, medications you manage, or what you hope to achieve with MedCare Assistant..."
                  multiline={true}
                  rows={4}
                  data-testid="input-experience"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="text-center">
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Ready to get started!</h3>
                <p className="text-gray-600 mb-6">
                  You've chosen <strong>{data.subscriptionType} mode</strong> which includes:
                </p>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Your Plan Summary:</h4>
                {data.subscriptionType === 'personal' ? (
                  <div className="space-y-1 text-sm">
                    <p>• Personal mode for {data.patientCount} senior{data.patientCount > 1 ? 's' : ''}</p>
                    <p>• Annual billing at $29.99/year</p>
                    <p>• Voice commands and AI assistance</p>
                    <p>• 14-day free trial</p>
                  </div>
                ) : (
                  <div className="space-y-1 text-sm">
                    <p>• Professional caregiver mode</p>
                    <p>• Starting with {data.householdCount} household{data.householdCount > 1 ? 's' : ''}</p>
                    <p>• Monthly billing: $4.99 base + ${(data.householdCount * 5).toFixed(2)} for households</p>
                    <p>• Up to 2 patients per household</p>
                    <p>• Advanced caregiver tools</p>
                    <p>• 14-day free trial</p>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <VoiceInput
                    id="firstName"
                    label="First Name"
                    showLabel={true}
                    value={data.firstName}
                    onChange={(value) => updateData({ firstName: value })}
                    placeholder="Your first name"
                    data-testid="input-firstName"
                  />
                  <VoiceInput
                    id="lastName"
                    label="Last Name"
                    showLabel={true}
                    value={data.lastName}
                    onChange={(value) => updateData({ lastName: value })}
                    placeholder="Your last name"
                    data-testid="input-lastName"
                  />
                </div>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between">
          <Button 
            variant="outline" 
            onClick={handleBack}
            disabled={step === 1}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          
          {step < 4 ? (
            <Button 
              onClick={handleNext}
              disabled={
                (step === 2 && !data.subscriptionType) ||
                (step === 4 && (!data.firstName || !data.lastName))
              }
              data-testid="button-next"
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button 
              onClick={handleComplete}
              disabled={
                !data.firstName || 
                !data.lastName || 
                !data.subscriptionType ||
                completeOnboardingMutation.isPending
              }
              data-testid="button-complete"
            >
              {completeOnboardingMutation.isPending ? "Setting up..." : "Complete Setup"}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}