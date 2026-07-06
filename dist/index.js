"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
// Infrastructure
const userRepository_1 = __importDefault(require("./infrastructure/repositories/userRepository"));
// Application (user)
const createUser_1 = __importDefault(require("./application/user/usecases/createUser"));
const getUser_1 = __importDefault(require("./application/user/usecases/getUser"));
const updateUser_1 = __importDefault(require("./application/user/usecases/updateUser"));
// Presentation (user)
const userController_1 = __importDefault(require("./presentation/user/userController"));
// --- Composition root: build the dependency graph from the outside in ---
const userRepository = new userRepository_1.default();
const createUser = new createUser_1.default(userRepository);
const getUser = new getUser_1.default(userRepository);
const updateUser = new updateUser_1.default(userRepository);
const userController = new userController_1.default(createUser, getUser, updateUser);
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});
app.use("/users", userController.router);
const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});
exports.default = app;
//# sourceMappingURL=index.js.map