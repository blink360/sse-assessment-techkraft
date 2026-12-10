import { Worker } from "bullmq";
import redisConnection from "../config/redis";
import {
  NotificationJobData,
  NotificationJobName,
} from "../lib/types/notification.types";

export const notificationWorker = new Worker<
  NotificationJobData,
  void,
  NotificationJobName
>(
  "booking-notifications",
  async (job: any) => {
    switch (job.name) {
      case "booking-confirmation": {
        const { bookingId, userId, totalAmount } = job.data;

        console.log("Booking confirmation:", {
          bookingId,
          userId,
          totalAmount,
        });

        break;
      }

      default:
        throw new Error(`Unknown job type: ${job.name}`);
    }
  },
  {
    connection: redisConnection,
    concurrency: 10,
  },
);

notificationWorker.on("completed", (job) => {
  console.log(`Notification job ${job.id} completed`);
});

notificationWorker.on("failed", (job, error) => {
  console.error(`Notification job ${job?.id} failed:`, error);
});
