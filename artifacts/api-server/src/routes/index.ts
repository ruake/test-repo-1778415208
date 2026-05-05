import { Router, type IRouter } from "express";
import healthRouter from "./health";
import channelsRouter from "./channels";
import questionsRouter from "./questions";
import flashcardsRouter from "./flashcards";
import blogRouter from "./blog";
import certificationsRouter from "./certifications";
import learningPathsRouter from "./learning-paths";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(channelsRouter);
router.use(questionsRouter);
router.use(flashcardsRouter);
router.use(blogRouter);
router.use(certificationsRouter);
router.use(learningPathsRouter);
router.use(statsRouter);

export default router;
