import { Request, Response, Router } from "express";
import UserUsecase from "../../application/user/usecases/userUsecase";

class UserController {
  public readonly router: Router;

  constructor(private readonly userUsecase: UserUsecase) {
    this.router = Router();
    this.registerRoutes();
  }

  private registerRoutes(): void {
    this.router.post("/", this.create);
    this.router.get("/:id", this.getById);
    this.router.patch("/:id", this.update);
  }

  private create = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await this.userUsecase.create({ name: req.body?.name });
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  private getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await this.userUsecase.getById(String(req.params.id));
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  private update = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = await this.userUsecase.update(String(req.params.id), {
        name: req.body?.name,
      });
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
}

export default UserController;
