import { Request, Response, NextFunction } from "express";
import { createBooking } from "../services/booking.service";
import { BookingRequest } from "../lib/types/booking.types";

// POST /api/bookings
export const bookTickets = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const bookingRequest = req.body as BookingRequest;

    const booking = await createBooking(bookingRequest);

    res.status(201).json({
      success: true,
      message: "Booking successful",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};
