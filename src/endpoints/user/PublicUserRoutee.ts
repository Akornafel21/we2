import express, { Request, Response, Router } from "express";
import { isAuthenticated } from "../../utils/AuthenticationUtils";
import { createToken, verifyToken, TokenPayload } from "../authentication/AuthenticationService";
import { User, UserDocument } from "../user/UserModel";

const router: Router = express.Router();

const PERSONAL_QUESTION: string = "Meine Lieblingsfarbe ist?";
const CORRECT_ANSWER: string = "Blau";

interface ChangePasswordBody {
    oldPassword?: unknown;
    QuestionToken?: unknown;
    Value?: unknown;
    newPassword?: unknown;
}

function sendAuthFailed(res: Response): void {
    res.status(401).json({ Error: "Authentication failed" });
}

router.post("/changePassword", isAuthenticated, async (req: Request, res: Response): Promise<void> => {
    const requester: TokenPayload = res.locals.user as TokenPayload;
    const body: ChangePasswordBody = (req.body ?? {}) as ChangePasswordBody;
    try {
        // Teil 1: altes Passwort prüfen, Frage + QuestionToken zurückgeben
        if (body.QuestionToken === undefined) {
            if (typeof body.oldPassword !== "string") {
                return sendAuthFailed(res);
            }
            const token: string | null = await createToken(requester.userID, body.oldPassword);
            if (!token) {
                return sendAuthFailed(res);
            }
            res.status(200).json({ QuestionToken: token, PersonalQuestion: PERSONAL_QUESTION });
            return;
        }
        // Teil 2: QuestionToken + Antwort prüfen, dann das neue Passwort speichern
        if (typeof body.QuestionToken !== "string" || body.Value !== CORRECT_ANSWER) {
            return sendAuthFailed(res);
        }
        const questionUser: TokenPayload | null = verifyToken(body.QuestionToken);
        if (!questionUser || questionUser.userID !== requester.userID) {
            return sendAuthFailed(res);
        }
        if (typeof body.newPassword !== "string" || !body.newPassword.trim()) {
            res.status(400).json({ Error: "newPassword is required" });
            return;
        }
        const user: UserDocument | null = await User.findOne({userID: requester.userID});
        if (!user) {
            return sendAuthFailed(res);
        }
        user.password = body.newPassword; // gehasht wird im pre-save-Hook des UserModel
        await user.save();
        res.status(200).json({ Success: "Password changed" });
    } catch (err: unknown) {
        console.error(err);
        res.status(500).json({ Error: "Internal server error" });
    }
});

export default router;