const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const connectDB = require('./config/db')
dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())




connectDB()








app.listen(process.env.PORT,()=>{
    console.log("Server is running on the port",process.env.PORT)
})