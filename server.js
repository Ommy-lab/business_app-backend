const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");

const app = express();

app.use(cors());
app.use(express.json());


const db = mysql.createConnection({
    host: "127.0.0.1",
    user: "root",
    password: "Ommy2004!",
    database: "business_app"
});

db.connect((err) => {
    if (err) {
        console.log("Database connection failed!");
        console.error(err);
    } else {
        console.log("Database connected successfully!");
    }
});

const PORT = 3000;

app.get("/", (req, res) => {
    res.send("Server is running!");
});

app.post("/users", (req, res) => {

    const { firstName, lastName, username, email, phone, country, password } = req.body;

    const sql = "INSERT INTO users (firstName, lastName, username, email, phone, country, password) VALUES (?, ?, ?, ?, ?, ?, ?)";

    db.query(sql, [firstName, lastName, username, email, phone, country, password], (err, result) => {
        if (err) {
            console.log(err);
            res.status(500).send("Error saving user");
        } else {
            res.send("Data inserted successfully!");
        }
    });
});
    app.listen(3000, () => {
    console.log("Server running on port 3000");
});