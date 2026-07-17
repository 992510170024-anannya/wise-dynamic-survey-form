import bcrypt from "bcrypt";

console.log(await bcrypt.hash("Admin@1234", 10));