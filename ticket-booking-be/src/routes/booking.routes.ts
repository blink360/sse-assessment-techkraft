import { Router } from "express";
import { bookTickets } from "../controllers/booking.controller";

const router = Router();

router.post("/", bookTickets);

export default router;
