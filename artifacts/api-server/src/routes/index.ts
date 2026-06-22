import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import jobsRouter from "./jobs";
import statsRouter from "./stats";
import broadcastRouter from "./broadcast";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(jobsRouter);
router.use(statsRouter);
router.use(broadcastRouter);

export default router;
