// const express = require("express");
// const TodoRouter = express.Router();
// const cron = require('node-cron');
// const nodemailer = require("nodemailer");


// const authMiddleware = require("../middlewares/auth.middleware")
// const TodoModel = require("../models/todo.model")
// const redis=require("../configs/redis.config")
// const BlacklistTokenModel=require("../models/blacklistToken.model")
// const PDFDocument = require('pdfkit');
// const fs = require('fs');

// TodoRouter.post("/add-todo", authMiddleware(["user", "admin"]), async(req, res) => {
//    //multiple user and admin tum chahte ho dono access kre tb we prefer this
//     try {
//         //only authenticated and logged in users are allowed
//         //attach the userId from AuthMiddleware
//         let userId=req.user
//         let todo = await TodoModel.create({...req.body,
//             userId: req.user
//         });
//         //delete the existing todos in redis,so that new todo will also be included in alltodos
//         redis.del(userId)
//         let populatedTodo = await TodoModel.findById(todo._id).populate("userId", "username")
//         res.status(200).json({ message: "Todo added", todo: populatedTodo })


//     } catch (err) {
//         res.status(400).json({ message: "Some error" })
//         console.log(err.message)
//     }

// })
// //caching is applied to this
// TodoRouter.get("/alltodos", authMiddleware(["user","admin"]), async(req, res) => {

//     try {
//         //check data is present in Redis
//         //if yes,send the response with Redis Data
//         //if no,get data from DB,store in redis and send a response
//         //Uses Key Value,
//         //Key should be used
//         let userId=req.user;
//         let cachedData=await redis.get(userId)
//         if(cachedData){
//             console.log("returning from redis cache")
//             return res.status(200).json({source:"cache",todos:JSON.parse(cachedData)})
//         }
//         //if not in cace, fetch from DB
//         console.log("cache miss-fetching from DB")
//         const todos = await TodoModel.find({ userId}).populate("userId", "username");

//         //store in redis for future 
//         await redis.set(userId,JSON.stringify(todos),"EX",300) //5min
//         return res.status(200).json({message:"todos list",todos})
//     } catch (err) {
//         console.log(err.message)
//         res.status(400).json({ message: "Error..." })

//     }


// })
// TodoRouter.delete("/delete-todo/:id",authMiddleware(["user","admin"]),async(req,res)=>{
//     try{
//         const {id}=req.params;
//         await TodoModel.findByIdAndDelete(id);
//         res.status(200).json({message:"Todo deleted"})

//     }catch(err){
//         res.status(500).json({message:"Error in deleting"})
//     }
// })
// //implementation/Integration of uitility modules, which provides a service of bulk adding the todos then after
// //sending the report to user's email
// //Cron will be running at every 2 hours,for test completed patients report will be sent to the mail
// //let say 2cr people updates aadhar per day
// //we cannot run DB updation for every user
// //store updation in cache ,give acknowldegement to user
// //run a Cron which updates the users changes in batch wise

// //bulk updation service
// TodoRouter.post("/bulk-add-todo",authMiddleware(["user","admin"]),async(req,res)=>{
//     //user will give array of todos
//     //store in reddis and provide the response
//     //let Cron runs at  every 1-min, which uploads todos in DB and finally send the email
//     let userId=req.user;
//     let todos=req.body;  //array of todos
//     todos.push(userId);
//     redis.set("BulkTodoUpdate",JSON.stringify(todos))
//     res.status(200).json({message:"Task is Scheduled , will receive report in email once it is finished"})

// })
// //run a cron which pushes Todos into DB and sends email

// cron.schedule(' */10 * * * * *', async() => {
//     let todos=await redis.get("BulkTodoUpdate")
//     if(todos){
//         todos=JSON.parse(todos)
//     let userId=todos[todos.length-1]
//     console.log("userId from cron",userId)
//     todos.pop()
//     let passedTodo=0
//     let failedTodo=0
//     for(let todo of todos){
//         try{
//             await TodoModel.create({...todo,userId})
//             passedTodo++
//         }catch(err){
//             failedTodo++
//         }
//     }
//     let report=`Bulk todo update report:Task initiated by: ${userId} passed todos are:${passedTodo}
//     failed Todos are: ${failedTodo}`
//   console.log(report);
//   const doc = new PDFDocument();
// //generating report
// doc.pipe(fs.createWriteStream('./reports/result.pdf'));

// doc
//   .font('Times-Roman')
//   .fontSize(25)
//   .text(report, 100, 100);
  
// doc.end()
// redis.del("BulkTodoUpdate");

// // Create a test account or replace with real credentials.
// const transporter = nodemailer.createTransport({
//   host: "smtp.gmail.com",
//   port: 587,
//   secure: false, // true for 465, false for other ports
//   auth: {
//     //we cannot directly use google email and pasword
//     //google has secuirity policy
//     //create an app in google acc,use that app s password
//     user: process.env.GOOGLE_APP_EMAIL,
//     pass: process.env.GOOGLE_APP_PASSWORD,
//   },
// });
// const info = await transporter.sendMail({
//     from: '"Khushi Panu" <khushipanu007@gmail.com>',
//     to: "khushipanu12@gmail.com, baz@example.com",
//     subject: "Hi khushi✔",
//     text: "Bulk todo report",
//     attachments:[
//         {
//             filename:"reports.pdf",
//             path:`./reports/result.pdf`
//         }
//     ]
    
//   });
// console.log("Cron finished")

//     }else{
//         console.log("No todos found to update Bulk")
//         return
//     }

// });


// module.exports = TodoRouter;

const express = require("express");
const TodoRouter = express.Router();
const cron = require('node-cron');
const nodemailer = require("nodemailer");
const fs = require('fs');
const PDFDocument = require('pdfkit');

const authMiddleware = require("../middlewares/auth.middleware");
const TodoModel = require("../models/todo.model");
// const redis = require("../configs/redis.config");
const BlacklistTokenModel = require("../models/blacklistToken.model");

// ✅ Add Todo
TodoRouter.post("/add-todo", authMiddleware(["user", "admin"]), async (req, res) => {
    try {
        let userId = req.user;
        let todo = await TodoModel.create({ ...req.body, userId });

        // Clear Redis cache for this user
        //await redis.del(userId);

        let populatedTodo = await TodoModel.findById(todo._id).populate("userId", "username");
        res.status(200).json({ message: "Todo added", todo: populatedTodo });
    } catch (err) {
        console.error(err.message);
        res.status(400).json({ message: "Some error" });
    }
});

// ✅ Get All Todos (with caching)
TodoRouter.get("/alltodos", authMiddleware(["user", "admin"]), async (req, res) => {
    try {
        let userId = req.user;
        let cachedData = await redis.get(userId);

        if (cachedData) {
            console.log("Returning from Redis cache");
            return res.status(200).json({ source: "cache", todos: JSON.parse(cachedData) });
        }

        console.log("Cache miss - fetching from DB");
        const todos = await TodoModel.find({ userId }).populate("userId", "username");

        //await redis.set(userId, JSON.stringify(todos), "EX", 300); // 5 min
        return res.status(200).json({ message: "Todos list", todos });
    } catch (err) {
        console.error(err.message);
        res.status(400).json({ message: "Error fetching todos" });
    }
});
//update todo
TodoRouter.patch("/update-todo/:id",authMiddleware(["user","admin"]),async(req,res)=>{
    try{
        let userId=req.user;
        const {id}=req.params;
        if(!id){
            return res.status(400).json({ message: "Missing todo ID" });
        }
        await TodoModel.findByIdAndUpdate(id,req.body);
        //await redis.del(userId);
        res.status(200).json({message:"Todo updated"})

    }catch(err){
         res.status(500).json({ message: "Error in deleting" });

    }
})

// ✅ Delete Todo (also clear cache)
TodoRouter.delete("/delete-todo/:id", authMiddleware(["user", "admin"]), async (req, res) => {
    try {
        const { id } = req.params;
        let userId = req.user;

        let deletedTodo = await TodoModel.findOneAndDelete({ _id: id, userId });

        if (!deletedTodo) {
            return res.status(404).json({ message: "Todo not found or unauthorized" });
        }

        //await redis.del(userId);
        res.status(200).json({ message: "Todo deleted" });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: "Error in deleting" });
    }
});

// ✅ Bulk Add (store in Redis for cron job)
TodoRouter.post("/bulk-add-todo", authMiddleware(["user", "admin"]), async (req, res) => {
    try {
        let userId = req.user;
        let todos = req.body; // Array of todos

        if (!Array.isArray(todos) || todos.length === 0) {
            return res.status(400).json({ message: "Invalid todos format" });
        }

        // Store in Redis
        //await redis.set("BulkTodoUpdate", JSON.stringify({ userId, todos }));

        res.status(200).json({ message: "Task is scheduled. You will receive a report via email." });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: "Error scheduling bulk add" });
    }
});

// ✅ Cron Job (every 10 seconds)
cron.schedule("*/10 * * * * *", async () => {
    try {
        let bulkData = await redis.get("BulkTodoUpdate");

        if (!bulkData) {
            console.log("No todos found for bulk update");
            return;
        }

        let { userId, todos } = JSON.parse(bulkData);
        let passedTodo = 0;
        let failedTodo = 0;

        for (let todo of todos) {
            try {
                await TodoModel.create({ ...todo, userId });
                passedTodo++;
            } catch (err) {
                failedTodo++;
            }
        }

        let report = `Bulk todo update report:\nTask initiated by: ${userId}\nPassed: ${passedTodo}\nFailed: ${failedTodo}`;
        console.log(report);

        // ✅ Generate PDF report
        const doc = new PDFDocument();
        if (!fs.existsSync("./reports")) {
            fs.mkdirSync("./reports");
        }
        doc.pipe(fs.createWriteStream("./reports/result.pdf"));
        doc.font("Times-Roman").fontSize(18).text(report, 100, 100);
        doc.end();

        // ✅ Clear Redis after processing
        //await redis.del("BulkTodoUpdate");

        // ✅ Send Email
        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.GOOGLE_APP_EMAIL,
                pass: process.env.GOOGLE_APP_PASSWORD,
            },
        });

        await transporter.sendMail({
            from: `"Todo App" <${process.env.GOOGLE_APP_EMAIL}>`,
            to: "khushipanu12@gmail.com",
            subject: "Bulk Todo Report",
            text: "Please find the attached report.",
            attachments: [{ filename: "result.pdf", path: "./reports/result.pdf" }],
        });

        console.log("Cron job completed and email sent.");
    } catch (err) {
        console.error("Cron job error:", err.message);
    }
});

module.exports = TodoRouter;
