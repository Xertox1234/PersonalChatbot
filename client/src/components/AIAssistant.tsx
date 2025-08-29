import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { VoiceInterface } from './VoiceInterface';
import { ChatAppointmentAction } from './ChatAppointmentAction';
import { Bot, User, Send, Layout, List } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  hasSchedulingAction?: boolean;
}

type FormatMode = 'standard' | 'compact';

interface AIAssistantProps {
  patientId?: string;
  className?: string;
  onScheduleAppointment?: () => void;
}

export function AIAssistant({ patientId, className, onScheduleAppointment }: AIAssistantProps) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hello! I'm here to help with medication questions and reminders. How can I assist you today?",
      timestamp: new Date(),
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formatMode, setFormatMode] = useState<FormatMode>('standard');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          message: content.trim(),
          sessionId,
          patientId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const result = await response.json();
      
      if (result.sessionId && !sessionId) {
        setSessionId(result.sessionId);
      }

      // Detect if the AI response suggests scheduling an appointment
      const hasSchedulingAction = result.response && (
        result.response.toLowerCase().includes('schedule') && 
        (result.response.toLowerCase().includes('appointment') || result.response.toLowerCase().includes('doctor'))
      );

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.response,
        timestamp: new Date(),
        hasSchedulingAction,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Chat Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceCommand = (command: string) => {
    sendMessage(command);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const formatMessage = (content: string, mode: FormatMode) => {
    if (mode === 'compact') {
      // Enhanced compact formatting for senior readability
      const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
      if (sentences.length > 1) {
        return (
          <div className="space-y-3">
            {sentences.map((sentence, index) => {
              const trimmed = sentence.trim();
              if (trimmed.length === 0) return null;
              return (
                <div key={index} className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-primary rounded-full mt-2.5 flex-shrink-0" />
                  <span className="text-base leading-7 text-foreground">{trimmed}</span>
                </div>
              );
            })}
          </div>
        );
      }
    }
    // Standard formatting with improved readability
    return <p className="text-base leading-7 text-foreground">{content}</p>;
  };

  return (
    <div className={cn("bg-card rounded-lg border border-border shadow-sm", className)}>
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Bot className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold text-foreground">AI Health Assistant</h3>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant={formatMode === 'standard' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFormatMode('standard')}
              className="touch-target"
              data-testid="button-format-standard"
            >
              <Layout className="h-4 w-4 mr-2" />
              Standard
            </Button>
            <Button
              variant={formatMode === 'compact' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFormatMode('compact')}
              className="touch-target"
              data-testid="button-format-compact"
            >
              <List className="h-4 w-4 mr-2" />
              Compact
            </Button>
          </div>
        </div>
        
        {/* Chat Messages */}
        <ScrollArea className="h-64 w-full rounded border mb-4" ref={scrollAreaRef}>
          <div className="p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex items-start space-x-3",
                  message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                )}
                data-testid={`message-${message.role}-${message.id}`}
              >
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarFallback className={cn(
                    "text-sm",
                    message.role === 'assistant' ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary'
                  )}>
                    {message.role === 'assistant' ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  </AvatarFallback>
                </Avatar>
                <div className={cn(
                  "rounded-lg p-3 max-w-[80%]",
                  message.role === 'assistant' ? 'bg-muted' : 'bg-primary text-primary-foreground'
                )}>
                  <div data-testid={`text-message-content-${message.id}`}>
                    {formatMessage(message.content, formatMode)}
                  </div>
                  {message.role === 'assistant' && message.hasSchedulingAction && onScheduleAppointment && (
                    <ChatAppointmentAction
                      onScheduleClick={onScheduleAppointment}
                      className="mt-3"
                    />
                  )}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex items-start space-x-3">
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-lg p-3">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        
        {/* Input Area */}
        <form onSubmit={handleSubmit} className="flex space-x-3">
          <VoiceInterface
            onCommand={handleVoiceCommand}
            className="flex-shrink-0"
          />
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about medications or voice your question..."
            className="flex-1 text-base bg-input border-border focus:ring-3 focus:ring-ring"
            disabled={isLoading}
            data-testid="input-ai-chat-message"
          />
          <Button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="touch-target bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 text-base font-medium"
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
