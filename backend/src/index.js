import dotenv from 'dotenv'
dotenv.config({path: "./.env"})

import connectDB from './db/index.js'
import { app } from './app.js'

const PORT = process.env.PORT || 8000

connectDB()
.then(()=>{
    app.listen(process.env.PORT|| 8000, ()=>{
        console.log(`Server is running at ${process.env.PORT}`);
       })
})
.catch((err)=>{
    console.log("MONGODB connection FAILD!!!",err);
})

