"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const userFactory_1 = __importDefault(require("../factories/userFactory"));
class UpdateUser {
    constructor(userRepository) {
        this.userRepository = userRepository;
    }
    async execute(id, dto) {
        if (!id) {
            throw new Error("id is required");
        }
        const existing = await this.userRepository.findById(id);
        if (!existing) {
            return null;
        }
        const updated = userFactory_1.default.update(existing, dto);
        return this.userRepository.update(updated);
    }
}
exports.default = UpdateUser;
//# sourceMappingURL=updateUser.js.map