import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import databaseConnection from "./src/lib/database.js";

import transactionRoute from "./src/routes/transaction.route.js";
import categoryRoute from "./src/routes/category.route.js";
import budgetRoute from "./src/routes/budget.route.js";
import adminRoute from "./src/routes/admin.route.js";

const app = express();

//for frontend connection 
app.use(cors({
    origin:"https://expense-dashboard-client-3q9t2fn7x-manan-korpes-projects.vercel.app",
    credentials:true
}));

//middlerware
app.use(express.static('public'))
app.use(cookieParser())
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({
  extended: true,
  limit: "10mb",
}));

app.get("/",(req,res)=>{
    res.end("<h1>SERVER WORKING</h1>")
})

app.use("/api/v1",categoryRoute);   //feture scope
app.use("/api/v1",transactionRoute);
app.use("/api/v1",adminRoute);
app.use("/api/v1",budgetRoute);

try {
    await databaseConnection(process.env.MONGODB_URI, process.env.DATABASE_NAME);  // db connection

    //run server
    app.listen(process.env.PORT || 5000,()=>{   
        console.log(`server run on : http://localhost:${process.env.PORT}`)
    })
} catch (error) {
    console.log(error.message);
}




