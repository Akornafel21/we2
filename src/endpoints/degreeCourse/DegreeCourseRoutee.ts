import express, { Request, Response, Router } from "express";
import { createToken, verifyToken, TokenPayload } from "../authentication/AuthenticationService";

const router: Router = express.Router();

const PERSONAL_QUESTION: string = "Meine Lieblingsfarbe ist?";
const CORRECT_ANSWER: string = "Blau";

interface LoginFormBody {
    userID?: unknown;
    password?: unknown;
    QuestionToken?: unknown;
    Value?: unknown;
}

function sendAuthFailed(res: Response): void {
    res.status(401).json({ Error: "Failed to create token: Authentication failed" });
}

// Form
router.post("/loginForm", async (req: Request, res: Response): Promise<void> => {
    const body: LoginFormBody = (req.body ?? {}) as LoginFormBody;
    try {
        // Teil 1: Credentials prüfen, Frage + QuestionToken zurückgeben
        if (body.QuestionToken === undefined) {
            if (typeof body.userID !== "string" || typeof body.password !== "string") {
                return sendAuthFailed(res);
            }
            const token: string | null = await createToken(body.userID, body.password);
            if (!token) {
                return sendAuthFailed(res);
            }
            res.status(200).json({ QuestionToken: token, PersonalQuestion: PERSONAL_QUESTION });
            return;
        }
        // Teil 2: QuestionToken + Antwort prüfen, dann denselben Token im Header ausgeben
        if (typeof body.QuestionToken !== "string" || body.Value !== CORRECT_ANSWER) {
            return sendAuthFailed(res);
        }
        const user: TokenPayload | null = verifyToken(body.QuestionToken);
        if (!user) {
            return sendAuthFailed(res);
        }
        res.setHeader("Authorization", "Bearer " + body.QuestionToken);
        res.status(200).json({ Success: "Token created successfully" });
    } catch (err: unknown) {
        console.error(err);
        res.status(500).json({ Error: "Failed to create token: Internal server error" });
    }
});

export default router;


// app.use(express.json());
// app.use(express.urlencoded({ extended: false }));   // ← новий рядок