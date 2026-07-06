"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
class UserController {
    constructor(createUser, getUser, updateUser) {
        this.createUser = createUser;
        this.getUser = getUser;
        this.updateUser = updateUser;
        this.create = async (req, res) => {
            try {
                const user = await this.createUser.execute({ name: req.body?.name });
                res.status(201).json(user);
            }
            catch (err) {
                res.status(400).json({ error: err.message });
            }
        };
        this.getById = async (req, res) => {
            try {
                const user = await this.getUser.execute(String(req.params.id));
                if (!user) {
                    res.status(404).json({ error: "User not found" });
                    return;
                }
                res.status(200).json(user);
            }
            catch (err) {
                res.status(400).json({ error: err.message });
            }
        };
        this.update = async (req, res) => {
            try {
                const user = await this.updateUser.execute(String(req.params.id), {
                    name: req.body?.name,
                });
                if (!user) {
                    res.status(404).json({ error: "User not found" });
                    return;
                }
                res.status(200).json(user);
            }
            catch (err) {
                res.status(400).json({ error: err.message });
            }
        };
        this.router = (0, express_1.Router)();
        this.registerRoutes();
    }
    registerRoutes() {
        this.router.post("/", this.create);
        this.router.get("/:id", this.getById);
        this.router.patch("/:id", this.update);
    }
}
exports.default = UserController;
//# sourceMappingURL=userController.js.map