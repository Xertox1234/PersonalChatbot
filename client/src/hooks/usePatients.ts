import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { User, CareRelationship } from "@shared/schema";

export interface PatientWithRelationship extends CareRelationship {
  patient: User;
}

export function usePatients() {
  const queryClient = useQueryClient();

  const patientsQuery = useQuery({
    queryKey: ['/api/patients'],
  });

  const addPatientMutation = useMutation({
    mutationFn: async (relationshipData: { patientId: string; relationshipType: string; permissions: any }) => {
      const response = await apiRequest('POST', '/api/care-relationships', relationshipData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients'] });
    },
  });

  return {
    patients: Array.isArray(patientsQuery.data) ? patientsQuery.data as PatientWithRelationship[] : [],
    isLoading: patientsQuery.isLoading,
    error: patientsQuery.error,
    addPatient: addPatientMutation.mutate,
    isAddingPatient: addPatientMutation.isPending,
  };
}

export function usePatientMedications(patientId: string) {
  const queryClient = useQueryClient();

  const medicationsQuery = useQuery({
    queryKey: ['/api/patients', patientId, 'medications'],
    enabled: !!patientId,
  });

  const medicationLogsQuery = useQuery({
    queryKey: ['/api/patients', patientId, 'medication-logs'],
    enabled: !!patientId,
  });

  const addMedicationMutation = useMutation({
    mutationFn: async (medicationData: any) => {
      const response = await apiRequest('POST', `/api/patients/${patientId}/medications`, medicationData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients', patientId, 'medications'] });
    },
  });

  const logMedicationMutation = useMutation({
    mutationFn: async (logData: any) => {
      const response = await apiRequest('POST', '/api/medication-logs', logData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients', patientId, 'medication-logs'] });
    },
  });

  return {
    medications: Array.isArray(medicationsQuery.data) ? medicationsQuery.data : [],
    medicationLogs: Array.isArray(medicationLogsQuery.data) ? medicationLogsQuery.data : [],
    isLoading: medicationsQuery.isLoading || medicationLogsQuery.isLoading,
    addMedication: addMedicationMutation.mutate,
    logMedication: logMedicationMutation.mutate,
    isAddingMedication: addMedicationMutation.isPending,
    isLoggingMedication: logMedicationMutation.isPending,
  };
}

export function usePatientAppointments(patientId: string) {
  const queryClient = useQueryClient();

  const appointmentsQuery = useQuery({
    queryKey: ['/api/patients', patientId, 'appointments'],
    enabled: !!patientId,
  });

  const addAppointmentMutation = useMutation({
    mutationFn: async (appointmentData: any) => {
      const response = await apiRequest('POST', `/api/patients/${patientId}/appointments`, appointmentData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patients', patientId, 'appointments'] });
    },
  });

  return {
    appointments: Array.isArray(appointmentsQuery.data) ? appointmentsQuery.data : [],
    isLoading: appointmentsQuery.isLoading,
    addAppointment: addAppointmentMutation.mutate,
    isAddingAppointment: addAppointmentMutation.isPending,
  };
}
