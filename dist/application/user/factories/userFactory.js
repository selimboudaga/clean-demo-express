"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto_1 = require("crypto");
const user_1 = __importDefault(require("../../../domain/entities/user"));
// Maps DTOs onto domain entities. Owns the rules for building a new User and
// for applying a partial update to an existing one.
class UserFactory {
    static create(dto) {
        const name = dto.name?.trim();
        if (!name) {
            throw new Error("name is required");
        }
        return new user_1.default((0, crypto_1.randomUUID)(), name);
    }
    static update(user, dto) {
        const updated = new user_1.default(user.id, user.name);
        if (dto.name !== undefined) {
            const name = dto.name.trim();
            if (!name) {
                throw new Error("name cannot be empty");
            }
            updated.name = name;
        }
        return updated;
    }
}
exports.default = UserFactory;
//# sourceMappingURL=userFactory.js.map