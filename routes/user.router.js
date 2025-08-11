const express = require("express");
require("dotenv").config();
const nodemailer = require("nodemailer");


const UserRouter = express.Router()
const bcrypt = require("bcrypt");
const saltRounds = 10
const UserModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const myPlaintextPassword = 's0/\/\P4$$w0rD';
const someOtherPlantextPassword = 'not_bacon';
const passport=require("passport")
const GitHubStrategy=require("passport-github2")
const BlacklistTokenModel=require("../models/blacklistToken.model")
//signup
//client dega pass email and password from req.body
//pass to be hashed before storing into db
//npm bcrypt ->helpes to hash the password
UserRouter.post("/signup", async(req, res) => {
    try {
        const { username, email, password, role } = req.body;
        //hash the raw password
        bcrypt.hash(password, saltRounds, async function(err, hash) {
            //store hash in your password DB
            if (err) {
                res.status(500).json({ msg: "Something went wrong" })
            } else {
                //hash generate
                console.log("password", password, "hashed Pass",
                        hash)
                    //store this pass in DB
                await UserModel.create({ username, email, password: hash, role })
                res.status(201).json({ message: "signup success" })
            }

        })
    } catch (err) {
        res.status(500).json({ message: "Something went wrong" })
    }
})
UserRouter.post("/login", async(req, res) => {
    try {
        const { email, password } = req.body;
        let user = await UserModel.findOne({ email });
        if (!user) {
            res.status(404).json({ msg: "User not found" })
        } else {
            //user found
            let hash = user.password;
            bcrypt.compare(password, hash).then(function(result) {
                if (result == true) {
                    //once password matched
                    //generate jwt and send along with the response
                    var accessToken=jwt.sign(
                        {userId:user._id,role:user.role},
                        process.env.JWT_SECRET_KEY,
                        {expiresIn:"1h"}
                    );
                    var refreshToken=jwt.sign(
                        {userId:user._id,role:user.role},
                        process.env.JWT_SECRET_KEY,
                        {expiresIn:300}
                    )
                    const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET_KEY)
                    console.log(token)
                    res.status(200).json({ msg: "login success", accessToken,refreshToken })

                } else {
                    res.status(404).json({ msg: "Wrong password" })
                }
            })
        }

    } catch (err) {
        res.status(500).json({ msg: "Something went wrong" })

    }
})
//github oauth
passport.use(new GitHubStrategy({
    clientID:process.env.GITHUB_CLIENT_ID,
    clientSecret:process.env.GITHUB_CLIENT_SECRET,
    callbackURL:process.env.CALLBACK_URL

},
function(accessToken,refreshToken,profile,done){
    console.log("profile from github",profile)
    return done(null,profile)
}

))
//calls github login/authorization page
UserRouter.get('/auth/github',
    passport.authenticate('github',{scope:['user:email']})
)
//callback route in case of login success/failure
UserRouter.get('/auth/github/callback',
    passport.authenticate('github',{session:false,failureRedirect:'/login'}),
    async function(req,res){
        console.log(req.user.id)
        const gitHubUserId=req.user.id;
        const user=await UserModel.find({profileId:gitHubUserId});
        if(!user){
            //user not found
            //store the user into db and generate token
            let newUser=await UserModel.create({profileId:gitHubUserId})
            //generate token
            var token=jwt.sign(
                {userId:newUser._id,role:newUser.role},
                process.env.JWT_SECRET_KEY
            )
        
        //succesful authentication,redirect home.
        res.json({message:"Login success",token})

        }else{
            //user found, so directly send a token
            var token=jwt.sign(
                {userId:user._id,role:user.role},
                process.env.JWT_SECRET_KEY
            )
            res.status(200).json({message:"Login success",token})
        }

    }
)
//sending emails
//test route
// Create a test account or replace with real credentials.
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    //we cannot directly use google email and pasword
    //google has secuirity policy
    //create an app in google acc,use that app s password
    user: process.env.GOOGLE_APP_EMAIL,
    pass: process.env.GOOGLE_APP_PASSWORD,
  },
});

UserRouter.get("/sendemail",async (req,res)=>{
    const info = await transporter.sendMail({
    from: '"Khushi Panu" <khushipanu007@gmail.com>',
    to: "khushipanu12@gmail.com, baz@example.com",
    subject: "Hi khushi✔",
    text: "keep learning abhi bhut kuch krna hai life mai?", // plain‑text body
    html: "<b>Hello world?</b>", // HTML body
  });
  res.status(201).json({message:"Email sent"})


})
UserRouter.post("/forget-password",async(req,res)=>{
    //email is sent through body
    try{
        const {email}=req.body;
        let user=await UserModel.findOne({email});
        if(!user) res.status(404).json({message:"user not found"})
        else{
            //localhost:3000/users/reset-password this would be new link
            let resetToken=jwt.sign(
                {userId:user._id},
                process.env.JWT_SECRET_KEY,{expiresIn:120}
            )
            let resetPasswordLink=`http://localhost:3000/users/reset-password?token=${resetToken}`;
            await transporter.sendMail({
    from: '"Khushi Panu" <khushipanu007@gmail.com>',
    to: user.email,
    subject: "Password reset link✔",
    text: "keep learning abhi bhut kuch krna hai life mai?", // plain‑text body
    html: `<b>Dear ${user.username},here is the password resent link finish the process
    within 10 minutes <h4> ${resetPasswordLink}</h4></b>`, // HTML body
  });            
            // res.json({message:"password reset link sent to registered email",link:resetPasswordLink})
            res.json({message:"password reset link is sent to registered email"});
        }


    }catch(err){
        res.status(500).json({message:"something went wrong,pls try again later"})

    }
})
UserRouter.post("/reset-password",async(req,res)=>{
    //token is from email and newPassword is from body
    const {token}=req.query;
    const {newPassword}=req.body;
    try{
          let decoded=jwt.verify(token,process.env.JWT_SECRET_KEY);
          if(decoded){
          //token verified successfully
          //receive new password from body and update in the db
          console.log(decoded)
          let user=await UserModel.findById(decoded.userId);//we wont use findByIdAndUpdate since we just wanna update password not Id
          
          bcrypt.hash(newPassword, saltRounds, async function(err, hash) {
            //store hash in your password DB
            if (err) {
                res.status(500).json({ msg: "Something went wrong" })
            } else {
                //hash generate
                // user.password=newPassword;  //raw pass needs to be stored as hashed password
                // await user.save();
                user.password=hash;  //raw pass needs to be stored as hashed password
                await user.save();
                //Blacklist the token to avoid misuse
                await BlacklistTokenModel.create({token}) //db mai aa jaega
                res.json({message:"password reset successful"})

                // console.log("password", password, "hashed Pass",
                //         hash)
                    //store this pass in DB
                // await UserModel.create({ username, email, password: hash, role })
            }

        })

    }
    

    }catch(err){
        if(err.message=="jwt expired") {
            res.status(403).json({message:"Password reset link expired,pls try again"})
        }else{
           res.status(500).json({message:"Something went wrong,pls try again later"})

        }
    }
  
    
})

module.exports = UserRouter;