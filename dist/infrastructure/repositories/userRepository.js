"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = require("fs");
const path_1 = __importDefault(require("path"));
const user_1 = __importDefault(require("../../domain/entities/user"));
// Simple file-based persistence for the demo. Data is stored as a JSON array
// of users at data/users.json (relative to the project root).
const DATA_FILE = path_1.default.join(__dirname, "..", "..", "..", "data", "users.json");
class UserRepository {
    async readAll() {
        try {
            const raw = await fs_1.promises.readFile(DATA_FILE, "utf-8");
            const records = JSON.parse(raw);
            return records.map((r) => new user_1.default(r.id, r.name));
        }
        catch (err) {
            // Missing file means an empty store; anything else is a real error.
            if (err.code === "ENOENT") {
                return [];
            }
            throw err;
        }
    }
    async writeAll(users) {
        await fs_1.promises.mkdir(path_1.default.dirname(DATA_FILE), { recursive: true });
        await fs_1.promises.writeFile(DATA_FILE, JSON.stringify(users, null, 2), "utf-8");
    }
    async create(user) {
        const users = await this.readAll();
        if (users.some((u) => u.id === user.id)) {
            throw new Error(`User with id "${user.id}" already exists`);
        }
        users.push(user);
        await this.writeAll(users);
        return user;
    }
    async findById(id) {
        const users = await this.readAll();
        return users.find((u) => u.id === id) ?? null;
    }
    async update(user) {
        const users = await this.readAll();
        const index = users.findIndex((u) => u.id === user.id);
        if (index === -1) {
            throw new Error(`User with id "${user.id}" not found`);
        }
        users[index] = user;
        await this.writeAll(users);
        return user;
    }
}
exports.default = UserRepository;
//# sourceMappingURL=userRepository.js.map