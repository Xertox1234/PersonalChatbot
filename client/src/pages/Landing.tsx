import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, 
  Mic, 
  Camera, 
  Shield, 
  Users, 
  Calendar,
  Clock,
  CheckCircle,
  ArrowRight,
  Star
} from 'lucide-react';

export default function Landing() {
  const handleLogin = () => {
    window.location.href = '/api/login';
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Heart className="h-6 w-6 text-primary-foreground" />
              </div>
              <h1 className="text-xl font-semibold text-foreground">MedCare Assistant</h1>
            </div>
            <Button
              onClick={handleLogin}
              className="touch-target bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 text-base font-medium"
              data-testid="button-login"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary/5 to-accent/5 py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <Badge variant="outline" className="mb-4 text-base px-4 py-2">
              <Mic className="h-4 w-4 mr-2" />
              Voice-First Design
            </Badge>
            <h1 className="text-4xl lg:text-6xl font-bold text-foreground mb-6 leading-tight">
              Senior Medication Management Made
              <span className="text-primary block">Simple & Safe</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed">
              Voice-activated medication reminders, AI-powered assistance, and caregiver support 
              designed specifically for seniors and their families.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button
                onClick={handleLogin}
                size="lg"
                className="touch-target bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 text-lg font-semibold"
                data-testid="button-get-started"
              >
                Get Started Free
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="touch-target px-8 py-4 text-lg font-semibold"
                data-testid="button-learn-more"
              >
                <Mic className="h-5 w-5 mr-2" />
                Try Voice Demo
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 lg:py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Everything Seniors Need for Safe Medication Management
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Designed with seniors in mind - large fonts, simple navigation, and voice-first interactions
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Voice-First Design */}
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Mic className="h-8 w-8 text-accent" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-4">Voice-First Design</h3>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Say "Take my blood pressure medication" or "Schedule a doctor's appointment" 
                  and we'll handle the rest with triple confirmation for safety.
                </p>
              </CardContent>
            </Card>

            {/* Photo Recognition */}
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Camera className="h-8 w-8 text-secondary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-4">Smart Photo Recognition</h3>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Simply take a photo of your medication bottle and our AI automatically 
                  adds all the details - name, dosage, and instructions.
                </p>
              </CardContent>
            </Card>

            {/* Family Caregivers */}
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-4">Family Caregiver Support</h3>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Adult children can help manage their parents' medications remotely 
                  with secure access and comprehensive activity logs.
                </p>
              </CardContent>
            </Card>

            {/* AI Assistant */}
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="h-8 w-8 text-accent" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-4">AI Health Coach</h3>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Get instant answers about your medications, drug interactions, 
                  and general health questions from our AI assistant.
                </p>
              </CardContent>
            </Card>

            {/* Appointment Integration */}
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Calendar className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-4">Appointment Coordination</h3>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Schedule doctor appointments and coordinate medication timing 
                  around your healthcare visits automatically.
                </p>
              </CardContent>
            </Card>

            {/* HIPAA Compliance */}
            <Card className="h-full hover:shadow-lg transition-shadow">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Shield className="h-8 w-8 text-destructive" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-4">HIPAA Compliant</h3>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Your health information is protected with enterprise-grade 
                  encryption and comprehensive audit trails.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 lg:py-24 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
              How It Works
            </h2>
            <p className="text-xl text-muted-foreground">
              Three simple steps to better medication management
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            <div className="text-center">
              <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-6 text-2xl font-bold text-primary-foreground">
                1
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-4">Add Your Medications</h3>
              <p className="text-base text-muted-foreground">
                Take photos of medication bottles or use voice commands to add them to your profile. 
                Our AI automatically extracts all the important details.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-6 text-2xl font-bold text-accent-foreground">
                2
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-4">Get Voice Reminders</h3>
              <p className="text-base text-muted-foreground">
                Receive gentle voice reminders when it's time to take medications. 
                Confirm with voice or tap - whatever feels more comfortable.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6 text-2xl font-bold text-secondary-foreground">
                3
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-4">Stay Connected</h3>
              <p className="text-base text-muted-foreground">
                Family caregivers can monitor progress and help from anywhere. 
                Professional caregivers can manage multiple patients efficiently.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 lg:py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
              Trusted by Families Everywhere
            </h2>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardContent className="p-8">
                <div className="flex items-center mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-lg text-foreground mb-6 leading-relaxed">
                  "Finally, a solution that my 82-year-old father can actually use! The voice commands 
                  make it so easy for him, and I can help manage his medications from across the country."
                </p>
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                    <span className="text-lg font-semibold">MJ</span>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Maria Johnson</p>
                    <p className="text-muted-foreground">Family Caregiver</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-8">
                <div className="flex items-center mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-lg text-foreground mb-6 leading-relaxed">
                  "As a home care nurse managing 15 patients, this app has revolutionized my workflow. 
                  The voice interface saves me hours every day, and families love the transparency."
                </p>
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                    <span className="text-lg font-semibold">DR</span>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Diana Rodriguez, RN</p>
                    <p className="text-muted-foreground">Professional Caregiver</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24 bg-primary/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
            Ready to Transform Medication Management?
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join thousands of families who trust MedCare Assistant for safe, simple medication management
          </p>
          <Button
            onClick={handleLogin}
            size="lg"
            className="touch-target bg-primary hover:bg-primary/90 text-primary-foreground px-12 py-4 text-xl font-bold"
            data-testid="button-cta-signup"
          >
            Start Your Free Trial
            <ArrowRight className="h-6 w-6 ml-2" />
          </Button>
          <p className="text-base text-muted-foreground mt-4">
            No credit card required • HIPAA compliant • 24/7 support
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 lg:mb-0">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Heart className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-semibold text-foreground">MedCare Assistant</span>
            </div>
            <div className="flex items-center space-x-6 text-muted-foreground">
              <span className="flex items-center space-x-2">
                <Shield className="h-4 w-4" />
                <span>HIPAA Compliant</span>
              </span>
              <span className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>24/7 Support</span>
              </span>
              <span className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4" />
                <span>FDA Guidelines</span>
              </span>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-border text-center">
            <p className="text-muted-foreground">
              © 2024 MedCare Assistant. Built for seniors, trusted by families.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
