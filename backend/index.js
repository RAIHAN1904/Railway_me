// index.js

const express = require("express");
const app = express();
const cors = require("cors");
const pool = require("./db");
const PORT = 8080;

// middleware
app.use(cors());
app.use(express.json());

app.post("/register", async (req, res) => {
    const { firstName, lastName, email, phone, password } = req.body;

    console.log("Received registration data:");
    console.log("First Name:", firstName);
    console.log("Last Name:", lastName);
    console.log("Email:", email);
    console.log("Phone:", phone);
    console.log("Password:", password);

    // Hardcoded OK response
    res.status(200).json({ message: "ok" });
});

// adding todo, in the database:
app.post("/todos", async(req, res) => {
    {
        try {
            console.log(req.body);
            const description = req.body.description;
            // alternative syn:
            // const { description } = req.body;

            const newQuery = await pool.query (
                "INSERT INTO todo (description) VALUES ($1) RETURNING *", [description]
            );
            // INSERT INTO todo (description) -> DOES QUERY, $1 IS placeholder,
            // returning * for sending the response back to user/client

            // we could have done await pool.query, but we did like this in case we need to print whether
            // we succeded, we can print newQuery.rows, and we will be able to see affected rows.

            res.json(newQuery.rows[0]); // Sends inserted row back to Postman/client


        } catch (err) {
            console.log(err.body);
        }
    }
});

// get a todo: 
app.get("/todos/:id", async(req, res) => {
    {
        try {
            const result = await executePython('sum.py', [5, 2]);
            res.json({ result: result });
        } catch (err) {
            res.status(500).json({ error: err.toString() });
        }
    }
});

// update a todo:
app.put("/todos/:id", async (req, res) => {
    {
        try {
            const id = req.params.id;
            const desc = req.body.description;

            // req param can be only one. if multiple then they are nested in the address bar like this
            // GET/user/42/post/99
            // app.get("/user/:userId/post/:postId", (req, res) => {
            //     console.log(req.params);
            // });

            const updateTodo = await pool.query (
                "UPDATE todo SET description = $1 WHERE todo_id = $2", [desc, id]
            );

            res.json("Todo was updated");

        } catch (err) {
            console.log(err.body);
        }
    }
});


// you can also add, delete, view_all etc. these are all called routes of the app, you can overload routes, but can't override.

app.listen(PORT, () => {
    console.log(`Server started at port ${PORT}`);
});