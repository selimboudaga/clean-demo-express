"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const userFactory_1 = __importDefault(require("../factories/userFactory"));
class CreateUser {
    constructor(userRepository) {
        this.userRepository = userRepository;
    }
    async execute(dto) {
        const user = userFactory_1.default.create(dto);
        return this.userRepository.create(user);
    }
}
exports.default = CreateUser;
//# sourceMappingURL=createUser.js.map