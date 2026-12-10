import { Request, Response, NextFunction } from "express";
import { getAllTickets, getTicketByTier } from "../services/ticket.service";

// GET /api/tickets
export const getTickets = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const tickets = await getAllTickets();

    res.status(200).json({
      success: true,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/tickets/:tier
export const getTicket = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const ticket = await getTicketByTier(String(req.params.tier));

    if (!ticket) {
      res.status(404).json({
        success: false,
        message: "Ticket tier not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};
