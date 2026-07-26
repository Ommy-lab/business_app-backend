import { User } from "../models/user.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";


const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    });
}

const registerUser = async (req, res) => {
try {
    const { firstName, lastName, username, email, phoneNumber, country, password } = req.body;

    //basic validation
    if (!firstName || !lastName || !username || !email || !phoneNumber || !country || !password) {
        return res.status(400).json({ message: "Please fill in all required fields" });
    }

    //check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
    }

    //password length validation
    if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    //create new user
    const user = await User.create({
        firstName,
        lastName,
        username,
        email: email.toLowerCase(),
        phoneNumber,
        country,
        password,
        loggedIn: false
    });

    res.status(201).json({
        message: "User registered successfully",
        user: {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            username: user.username,
            email: user.email,
            phoneNumber: user.phoneNumber,
            country: user.country
        }
    });
} catch (error) {

    res.status(500).json({
        message: "Internal Server error", error: error.message });
}
};

const loginUser = async (req, res) => {
    try {

        //checking if the User already exists
        const { email, password } = req.body;

        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(400).json({ message: "User does not exist" });
        }

        //checking if the password is correct
        const isPasswordCorrect = await user.comparePassword(password);
        if (!isPasswordCorrect) {
            return res.status(400).json({ message: "Invalid credentials" })
        }

        //compare passwords
        const isMatch = await user.comparePassword(password);
        if (!isMatch)
            return res.status(400).json({ message: "Invalid credentials" })

        //generate token
        user.loggedIn = true;
        await user.save({ validateModifiedOnly: true });

        const token = generateToken(user._id);  // CALL the helper here, inside loginUser

        res.status(200).json({ message: "User logged in successfully",
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                username: user.username,
                email: user.email,
                phoneNumber: user.phoneNumber,
                country: user.country
            },
            token
        })
        } catch (error) {
            res.status(500).json({ message: "Internal Server error",
                error: error.message })
        }
};

const logoutUser = async (req, res) => {
    try {
        req.user.loggedIn = false;
        await req.user.save({ validateModifiedOnly: true });

        res.status(200).json({
            message: "User logged out successfully" });
    } catch (error) {
        res.status(500).json({
            message:"Internal Server error",error: error.message })
    }
};

const getUserProfile = async (req, res) => {
    try {
        res.status(200).json({
            user: {
                id: req.user._id,
                firstName: req.user.firstName,
                lastName: req.user.lastName,
                username: req.user.username,
                email: req.user.email,
                phoneNumber: req.user.phoneNumber,
                country: req.user.country,
                loggedIn: req.user.loggedIn
            }
        });
    } catch (error) {
        res.status(500).json({
            message: "Internal Server error",
            error: error.message
        });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        // Check if user exists
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(400).json({ message: "User does not exist" });
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');

        // hash the token before saving it to the database for security reasons
        const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15min from now

        await user.save({ validateModifiedOnly: true });
        
        // Here you would send the resetToken to the user's email
        // For this example, we'll just return it in the response
        res.status(200).json({ message: "Password reset token generated", resetToken });
    } catch (error) {
        res.status(500).json({ message: "Internal Server error", error: error.message });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ message: "Token and new password are required" });
        }

        // hash the incoming token the same way , so we can compare it to what's stored in the database
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        // Find user by reset token and check if token is still valid
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() } // token is not expired
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired password reset token" });
        }

        // Update user's password and clear the reset token fields
        user.password = newPassword;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        res.status(200).json({ message: "Password has been reset successfully" });
    } catch (error) {
        res.status(500).json({ message: "Internal Server error", error: error.message });
    }
};


export {
    registerUser,
    loginUser,
    logoutUser,
    getUserProfile,
    forgotPassword,
    resetPassword
}