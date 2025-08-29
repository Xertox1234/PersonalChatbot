import { tourService } from './services/tour';

export async function seedPredefinedTours() {
  console.log('Seeding predefined tours...');

  try {
    // Getting Started Tour
    await tourService.createTour({
      name: 'getting-started',
      title: 'Getting Started with MedCare',
      description: 'Learn the basics of navigating your medication management app',
      category: 'getting_started',
      targetRole: 'patient',
      estimatedDuration: 240,
      difficulty: 'beginner',
      steps: [
        {
          stepNumber: 0,
          title: 'Welcome to MedCare Assistant',
          spokenText: 'Welcome to MedCare Assistant! I\'m here to help you manage your medications safely and easily. This tour will show you the main features of the app.',
          pauseDuration: 4000,
        },
        {
          stepNumber: 1,
          title: 'Your Medication Dashboard',
          spokenText: 'This is your main dashboard. Here you can see your daily medications, upcoming doses, and recent activity. Everything is designed to be clear and easy to read.',
          targetSelector: '.medication-dashboard',
          highlightType: 'outline',
          pauseDuration: 5000,
        },
        {
          stepNumber: 2,
          title: 'Voice Commands',
          spokenText: 'You can use voice commands throughout the app. Just look for the microphone button and speak naturally. Try saying "show my medications" or "log medication".',
          targetSelector: '[data-testid="button-voice-toggle"]',
          highlightType: 'circle',
          pauseDuration: 6000,
        },
        {
          stepNumber: 3,
          title: 'AI Assistant',
          spokenText: 'Your AI assistant is always available to answer questions about your medications. You can ask about side effects, interactions, or general health questions.',
          targetSelector: '.ai-assistant',
          highlightType: 'outline',
          pauseDuration: 5000,
        },
        {
          stepNumber: 4,
          title: 'Help is Always Available',
          spokenText: 'If you need help at any time, look for the help button. You can always restart tours or get assistance with any feature.',
          pauseDuration: 4000,
        },
      ],
    });

    // Medication Management Tour
    await tourService.createTour({
      name: 'medication-management',
      title: 'Managing Your Medications',
      description: 'Learn how to add, track, and log your medications',
      category: 'medications',
      targetRole: 'patient',
      estimatedDuration: 360,
      difficulty: 'beginner',
      steps: [
        {
          stepNumber: 0,
          title: 'Medication Management Overview',
          spokenText: 'Let\'s learn how to manage your medications. You can add new medications, log when you take them, and track your medication schedule.',
          pauseDuration: 4000,
        },
        {
          stepNumber: 1,
          title: 'Adding a New Medication',
          spokenText: 'To add a new medication, click the "Add Medication" button. You can type the information or use your camera to scan the prescription bottle.',
          targetSelector: '[data-testid="button-add-medication"]',
          highlightType: 'outline',
          waitForInteraction: true,
          requiredAction: 'click',
          voiceCommands: ['add medication', 'new medication', 'add new medicine'],
          pauseDuration: 5000,
        },
        {
          stepNumber: 2,
          title: 'Using the Camera Scanner',
          spokenText: 'The camera scanner can read your prescription bottle labels automatically. This makes adding medications quick and accurate.',
          targetSelector: '[data-testid="button-camera-scan"]',
          highlightType: 'circle',
          pauseDuration: 5000,
        },
        {
          stepNumber: 3,
          title: 'Daily Medication Log',
          spokenText: 'When it\'s time to take your medication, you can log it here. Click "Mark as Taken" or use voice commands like "I took my medication".',
          targetSelector: '.medication-log-item',
          highlightType: 'outline',
          pauseDuration: 6000,
        },
        {
          stepNumber: 4,
          title: 'Voice Logging',
          spokenText: 'You can log medications using voice commands. Try saying "I took my metformin" or "mark blood pressure medication as taken".',
          targetSelector: '[data-testid="button-voice-toggle"]',
          highlightType: 'circle',
          pauseDuration: 5000,
        },
        {
          stepNumber: 5,
          title: 'Medication Schedule',
          spokenText: 'Your medication schedule shows when each medication should be taken. Green means taken, yellow means due soon, and red means overdue.',
          pauseDuration: 5000,
        },
      ],
    });

    // Appointment Scheduling Tour
    await tourService.createTour({
      name: 'appointment-scheduling',
      title: 'Scheduling Appointments',
      description: 'Learn how to schedule and manage healthcare appointments',
      category: 'appointments',
      targetRole: 'patient',
      estimatedDuration: 300,
      difficulty: 'beginner',
      steps: [
        {
          stepNumber: 0,
          title: 'Appointment Management',
          spokenText: 'Let\'s learn how to schedule and manage your healthcare appointments. This helps keep track of all your medical visits.',
          pauseDuration: 4000,
        },
        {
          stepNumber: 1,
          title: 'Schedule New Appointment',
          spokenText: 'To schedule a new appointment, click the "Schedule Appointment" button. You can enter all the details including doctor, date, and location.',
          targetSelector: '[data-testid="button-schedule-appointment"]',
          highlightType: 'outline',
          waitForInteraction: true,
          requiredAction: 'click',
          voiceCommands: ['schedule appointment', 'book appointment', 'new appointment'],
          pauseDuration: 5000,
        },
        {
          stepNumber: 2,
          title: 'Appointment Details',
          spokenText: 'Fill in your appointment details. You can use voice input for any field by clicking the microphone button next to it.',
          pauseDuration: 5000,
        },
        {
          stepNumber: 3,
          title: 'Voice Input for Forms',
          spokenText: 'Notice the microphone buttons next to text fields. You can speak your doctor\'s name, appointment reason, or any other details instead of typing.',
          targetSelector: '.voice-input-field',
          highlightType: 'circle',
          pauseDuration: 6000,
        },
        {
          stepNumber: 4,
          title: 'Upcoming Appointments',
          spokenText: 'Your upcoming appointments are displayed clearly with date, time, and doctor information. You\'ll see them on your main dashboard too.',
          targetSelector: '.appointments-list',
          highlightType: 'outline',
          pauseDuration: 5000,
        },
      ],
    });

    // Voice Commands Tour
    await tourService.createTour({
      name: 'voice-commands',
      title: 'Using Voice Commands',
      description: 'Master voice commands for hands-free app navigation',
      category: 'voice_commands',
      targetRole: 'patient',
      estimatedDuration: 420,
      difficulty: 'intermediate',
      steps: [
        {
          stepNumber: 0,
          title: 'Voice Command Basics',
          spokenText: 'Voice commands make using the app easier and more natural. Let\'s learn the most useful voice commands for managing your health.',
          pauseDuration: 4000,
        },
        {
          stepNumber: 1,
          title: 'Activating Voice Input',
          spokenText: 'Look for microphone buttons throughout the app. Click one to start listening, then speak clearly and naturally.',
          targetSelector: '[data-testid="button-voice-toggle"]',
          highlightType: 'circle',
          pauseDuration: 5000,
        },
        {
          stepNumber: 2,
          title: 'Medication Voice Commands',
          spokenText: 'For medications, try saying: "I took my metformin", "Show my medications", "Add new medication", or "When is my next dose?"',
          pauseDuration: 6000,
        },
        {
          stepNumber: 3,
          title: 'Appointment Voice Commands',
          spokenText: 'For appointments, say: "Schedule appointment", "Show my appointments", "When is my next appointment?", or "Cancel appointment".',
          pauseDuration: 6000,
        },
        {
          stepNumber: 4,
          title: 'AI Assistant Voice Chat',
          spokenText: 'You can have full conversations with your AI assistant using voice. Just click the microphone and ask questions naturally.',
          targetSelector: '.ai-assistant .voice-interface',
          highlightType: 'outline',
          pauseDuration: 5000,
        },
        {
          stepNumber: 5,
          title: 'Navigation Voice Commands',
          spokenText: 'You can also navigate with voice: "Go to medications", "Show dashboard", "Open help", or "Start tour".',
          pauseDuration: 5000,
        },
        {
          stepNumber: 6,
          title: 'Voice Tips',
          spokenText: 'Speak clearly and wait for the app to process your command. If it doesn\'t understand, try rephrasing or using simpler words.',
          pauseDuration: 5000,
        },
      ],
    });

    // Professional Caregiver Tour
    await tourService.createTour({
      name: 'professional-caregiver',
      title: 'Professional Caregiver Features',
      description: 'Learn how to manage multiple patients as a healthcare professional',
      category: 'getting_started',
      targetRole: 'professional_caregiver',
      estimatedDuration: 480,
      difficulty: 'intermediate',
      steps: [
        {
          stepNumber: 0,
          title: 'Professional Dashboard',
          spokenText: 'Welcome to the professional caregiver interface. You can manage multiple patients, track their medication adherence, and coordinate care.',
          pauseDuration: 4000,
        },
        {
          stepNumber: 1,
          title: 'Patient Sidebar',
          spokenText: 'The patient sidebar shows all your assigned patients. Click on any patient to view their medication schedule and health information.',
          targetSelector: '.patient-sidebar',
          highlightType: 'outline',
          pauseDuration: 5000,
        },
        {
          stepNumber: 2,
          title: 'Adding New Patients',
          spokenText: 'Add new patients using the "Add New Patient" button. You can send them invitations to connect their accounts.',
          targetSelector: '[data-testid="button-add-patient"]',
          highlightType: 'circle',
          pauseDuration: 5000,
        },
        {
          stepNumber: 3,
          title: 'Patient Overview',
          spokenText: 'When you select a patient, you see their complete medication schedule, recent activity, and upcoming appointments.',
          pauseDuration: 5000,
        },
        {
          stepNumber: 4,
          title: 'Medication Monitoring',
          spokenText: 'Monitor medication adherence with color-coded indicators. Green means taken on time, yellow means delayed, red means missed.',
          pauseDuration: 5000,
        },
        {
          stepNumber: 5,
          title: 'Voice Commands for Professionals',
          spokenText: 'Use voice commands like "Show John\'s medications", "Switch to patient Mary", or "Update medication schedule".',
          pauseDuration: 5000,
        },
        {
          stepNumber: 6,
          title: 'Care Coordination',
          spokenText: 'You can coordinate with family caregivers and other healthcare providers through the shared patient dashboard.',
          pauseDuration: 5000,
        },
      ],
    });

    console.log('Successfully seeded predefined tours!');
  } catch (error) {
    console.error('Error seeding tours:', error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedPredefinedTours().then(() => {
    console.log('Tour seeding complete');
    process.exit(0);
  }).catch((error) => {
    console.error('Tour seeding failed:', error);
    process.exit(1);
  });
}