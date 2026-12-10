import { Router } from "express";
import { getTickets, getTicket } from "../controllers/ticket.controller";

const router = Router();

router.get("/", getTickets);
router.get("/:tier", getTicket);

export default router;
