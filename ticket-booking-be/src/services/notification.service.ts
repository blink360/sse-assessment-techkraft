import { notificationQueue } from "../queues/notification.queue";

interface BookingNotification {
  bookingId: string;
  userId: string;
  totalAmount: number;
}

export const sendBookingConfirmation = async (
  data: BookingNotification
): Promise<void> => {
  await notificationQueue.add(
    "booking-confirmation",
    data,
    {
      jobId: `booking-confirmation-${data.bookingId}`,
    }
  );
};
