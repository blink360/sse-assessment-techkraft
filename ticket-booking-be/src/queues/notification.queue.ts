import { Queue } from "bullmq";
import redisConnection from "../config/redis";

export const notificationQueue = new Queue("booking-notifications", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});
