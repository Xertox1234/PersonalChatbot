import { useQuery } from '@tanstack/react-query';
import type { Subscription } from '@shared/schema';

export function useSubscription() {
  const { data: subscription, isLoading } = useQuery<Subscription | null>({
    queryKey: ['/api/subscription/status'],
    retry: false,
  });

  return {
    subscription,
    isLoading,
    hasActiveSubscription: !!subscription?.status && ['trial', 'active'].includes(subscription.status),
    needsOnboarding: !subscription,
    isTrialing: subscription?.status === 'trial',
    isProfessional: subscription?.type === 'professional',
    isPersonal: subscription?.type === 'personal',
  };
}