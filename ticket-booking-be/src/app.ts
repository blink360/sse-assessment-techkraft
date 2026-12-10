import express from "express";
import cors from "cors";
import ticketRoutes from "./routes/ticket.routes";
import bookingRoutes from "./routes/booking.routes";
import { errorHandler } from "./middlewares/errorHandler";

const app = express();


app.use(cors());
app.use(express.json());

app.use("/api/tickets", ticketRoutes);
app.use("/api/bookings", bookingRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorHandler);

export default app;
