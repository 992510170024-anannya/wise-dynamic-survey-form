import bcrypt from "bcrypt";

const hash = "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

const passwords = [
  "Admin@1234",
  "admin",
  "admin123",
  "password",
  "Password@123",
  "123456",
  "rb_admin",
  "password1234"
];

for (const pwd of passwords) {
  console.log(`${pwd}:`, await bcrypt.compare(pwd, hash));
}