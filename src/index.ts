import express from "express";

// Infrastructure
import UserRepository from "./infrastructure/repositories/userRepository";
// Application (user)
import UserUsecase from "./application/user/usecases/userUsecase";
// Presentation (user)
import UserController from "./presentation/user/userController";

// --- Composition root: build the dependency graph from the outside in ---
const userRepository = new UserRepository();
const userUsecase = new UserUsecase(userRepository);
const userController = new UserController(userUsecase);

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/users", userController.router);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

export default app;
