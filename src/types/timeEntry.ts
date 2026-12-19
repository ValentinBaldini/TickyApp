export type TimeEntry = {
  id: string;
  ticketId: string;
  date: string;
  hours: number;
  hourlyRate: number;
  description?: string;
  createdAt: string;
};