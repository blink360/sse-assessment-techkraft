export interface BookingConfirmationJob {
  bookingId: string;
  userId: string;
  totalAmount: number;
}

export type NotificationJobData = BookingConfirmationJob;

export type NotificationJobName = "booking-confirmation";