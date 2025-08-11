const cors=require("cors")
const express = require("express");
const main = require("./configs/mongodb.config")
const UserRouter = require("./routes/user.router")
const TodoRouter = require("./routes/todo.router")
const redis=require("./configs/redis.config")
const app = express();
app.use(cors()) //cors middleware
const passport=require("passport")
require("dotenv").config()
app.use(express.json());
// redis.set("myKey","Myvalue from Nodejs")
//test how redis works from Nodejs
app.use(passport.initialize()); 
main()

// ioredis supports the node.js callback style
const port = process.env.PORT;
// redis.get("myKey", (err, result) => {
//   if (err) {
//     console.error(err);
//   } else {
//     console.log(result); // Prints "value"
//   }
// });

// Or ioredis returns a promise if the last argument isn't a function
// redis.get("myKey").then((result) => {
//   console.log(result); // Prints "value"
//});

//handling undefined routes
app.use("/users", UserRouter);
app.use("/todo", TodoRouter)


app.use((req, res) => {
    res.json({ msg: "Request is undefined" })
})
app.get("/login",(req,res)=>{
    res.send("Pls login again")
})
app.listen(port, () => {
    console.log(`server running on port ${port}`)
})