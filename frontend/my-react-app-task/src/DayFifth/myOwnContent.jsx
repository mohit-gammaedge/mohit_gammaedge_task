// Password hashing...

// during register password convert into hashed...
// const password = "Mohit@123";

// const hashedPassword = await bcrypt.hash(password, 12);

// console.log(hashedPassword);

// during login fetch stored password...
// const isMatch = await bcrypt.compare(
//     "Mohit@123",
//     storedHashedPassword
// );

// if (isMatch) {
//     console.log("Login successful");
// } else {
//     console.log("Invalid password");
// }

// Important: We don't decrypt the hashed password. We verify the entered password against the stored hash.


// ---------------------------*********************************************------------------------------

// Docker basics
// CI/CD overview