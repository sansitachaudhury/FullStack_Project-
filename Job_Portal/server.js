const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const SECRET = "secretkey";
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const app = express();
app.use(cors());
app.use(express.json());
// MySQL connection
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Sansitamysql", 
    database: "job_portal"
});
db.connect(err => {
    if (err){
        console.log("DB error:", err);
    } else{
        console.log("MySQL Connected");
    }
});
// POST job
app.post("/jobs", (req, res) => {
    const { title, company, location, desc } = req.body;
    const sql = "INSERT INTO jobs (title, company, location, description) VALUES (?, ?, ?, ?)";
    db.query(sql, [title, company, location, desc], (err, result) => {
        if (err){
            console.log(err);
            return res.status(500).send("Error inserting job");
        }
        res.json({ message: "Job saved" });
    });
});
// GET jobs
app.get("/jobs", (req, res) => {
    db.query("SELECT * FROM jobs", (err, results) => {
        if (err){
            console.log(err);
            return res.status(500).send("Error fetching jobs");
        }
        res.json(results);
    });
});
app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});
app.delete("/jobs/:id", (req, res) => {
    const id = req.params.id;
    db.query("DELETE FROM jobs WHERE id = ?", [id], (err, result) => {
        if (err){
            console.log(err);
            return res.status(500).send("Error deleting job");
        }
        res.json({ message: "Job deleted" });
    });
});
app.get("/search", (req, res) => {
    const { title, location } = req.query;
    let sql = "SELECT * FROM jobs WHERE 1=1";
    let params = [];
    if (title){
        sql += " AND title LIKE ?";
        params.push(`%${title}%`);
    }
    if (location){
        sql += " AND location LIKE ?";
        params.push(`%${location}%`);
    }
    db.query(sql, params, (err, results) => {
        if (err){
            console.log(err);
            return res.status(500).send("Search error");
        }
        res.json(results);
    });
});
app.post("/register", async (req, res) => {
    const {email,password} = req.body;
    const hashed = await bcrypt.hash(password, 10);
    db.query(
        "INSERT INTO users (email, password) VALUES (?, ?)",
        [email, hashed],
        (err) => {
            if(err) return res.status(500).send("Error");
            res.json({message: "User registered"});
        }
    );
});
// login api
app.post("/login", (req,res) => {
    const {email,password} = req.body;
    db.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
        async (err, results) => {
            if (results.length === 0) return res.status(401).send("User not found");
            const user = results[0];
            const match = await bcrypt.compare(password, user.password);
            if (!match) return res.status(401).send("Wrong password");
            const token = jwt.sign({ id: user.id }, SECRET);
            res.json({ token });
        }
    );
});