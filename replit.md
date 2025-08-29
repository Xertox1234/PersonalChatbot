# Overview

MedCare Assistant is a comprehensive senior medication management PWA (Progressive Web App) designed to provide voice-first medication support for elderly patients and their caregivers. The application features multi-patient management capabilities, AI-powered assistance using Claude, medication recognition through OCR technology, and comprehensive appointment scheduling. Built with accessibility and ease-of-use as primary concerns, it targets the growing senior health tech market with HIPAA-compliant data handling and robust caregiver workflows.

# User Preferences

Preferred communication style: Simple, everyday language.

## Senior-Friendly Design Guidelines

The application follows strict senior-friendly design principles to ensure accessibility and ease of use:

### Voice Input Integration
- **Universal Voice Input**: Every text input field must include a microphone button allowing users to speak their input instead of typing
- **Voice-First Approach**: Voice commands and speech-to-text should be the primary interaction method, with traditional input as backup
- **Clear Voice Feedback**: Provide visual and audio confirmation when voice input is recognized and processed

### Typography and Visual Design  
- **Large Font Sizes**: Minimum 18px base font size with ability to scale larger
- **High Contrast**: Strong color contrast ratios (minimum 4.5:1) for all text and UI elements
- **Simple Language**: Use everyday words, avoid medical jargon, provide clear explanations
- **Minimal UI Clutter**: Clean, uncluttered interfaces with plenty of whitespace

### Touch and Interaction Design
- **Large Touch Targets**: Minimum 48px touch targets for all interactive elements
- **Simple Navigation**: Clear, linear navigation flows with prominent back/forward buttons
- **Error Prevention**: Clear validation with helpful error messages in plain language
- **Confirmation Patterns**: Triple confirmation for critical actions like taking medication

### Accessibility Features
- **Screen Reader Support**: Full ARIA labels and semantic HTML structure
- **Keyboard Navigation**: Full keyboard accessibility for all functionality
- **Motion Sensitivity**: Respect prefers-reduced-motion settings
- **Loading States**: Clear loading indicators with progress feedback

### Content Strategy
- **Progressive Disclosure**: Show only essential information first, allow drilling down for details
- **Contextual Help**: Always available help text and voice assistance
- **Familiar Metaphors**: Use real-world metaphors and familiar language patterns

# System Architecture

## Frontend Architecture
The client application uses **React 19** with **TypeScript** and **Vite** as the build tool, following a modern component-based architecture. The UI leverages **Tailwind CSS** for styling with **shadcn/ui** components providing a consistent design system. The application implements **Wouter** for client-side routing and **TanStack Query** for server state management and caching. The architecture emphasizes accessibility with touch-friendly interfaces, voice commands, and senior-friendly design patterns.

## Backend Architecture  
The server runs on **Node.js** with **Express.js** providing RESTful API endpoints. The architecture separates concerns into distinct service layers including Claude AI integration, OCR processing, and voice command handling. Session management uses **connect-pg-simple** with PostgreSQL storage, and authentication flows through **Replit Auth** with OIDC/OAuth2. The server implements middleware for request logging, error handling, and CORS management.

## Database Design
**PostgreSQL** serves as the primary database with **Drizzle ORM** providing type-safe database operations and migrations. The schema implements multi-tenancy through care relationships, supporting both family and professional caregivers managing multiple patients. Key entities include users, medications, medication logs, appointments, voice commands, and AI chat sessions with comprehensive audit trails and HIPAA-compliant data structures.

## Voice and AI Integration
Voice functionality combines client-side **Web Speech API** with server-side **Google Speech-to-Text** for enhanced accuracy. **Claude AI** (specifically claude-sonnet-4-20250514) powers medication analysis, voice command interpretation, and conversational assistance. The system implements triple confirmation patterns for safety-critical operations and maintains conversation context through structured AI chat sessions.

## PWA Implementation
The application implements full PWA capabilities with **service workers** for offline functionality, **web app manifest** for native-like installation, and optimized caching strategies. Push notifications handle medication reminders, and the app provides offline voice recognition fallbacks for critical functions.

# External Dependencies

## AI and ML Services
- **Anthropic Claude API**: Primary AI assistant for medication guidance, voice command processing, and conversational support
- **Google Speech-to-Text API**: Server-side voice recognition with medical vocabulary optimization
- **Veryfi OCR API**: Prescription bottle and medication label text extraction

## Database and Infrastructure  
- **Neon PostgreSQL**: Serverless PostgreSQL database with connection pooling via @neondatabase/serverless
- **Replit Auth**: OAuth2/OIDC authentication system with session management

## Communication Services
- **Twilio**: Voice calling capabilities for emergency contacts and caregiver notifications (configured but not fully implemented)
- **Google Fonts**: Inter font family for consistent typography

## Development and Deployment
- **Replit**: Primary development and deployment platform with integrated tooling
- **Vite**: Frontend build tool with HMR and development server
- **TypeScript**: Type safety across frontend, backend, and shared schemas

## UI and Component Libraries
- **Radix UI**: Accessible component primitives for complex UI patterns
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Lucide Icons**: Consistent iconography throughout the application
- **shadcn/ui**: Pre-built component library with Tailwind integration