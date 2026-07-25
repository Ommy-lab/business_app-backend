import { User } from "../models/user.js";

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

            res.status(200).json({ message: "User logged in successfully",
                user: {
                    id: user._id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    username: user.username,
                    email: user.email,
                    phoneNumber: user.phoneNumber,
                    country: user.country
                }
            })
        } catch (error) {
            res.status(500).json({ message: "Internal Server error",
                error: error.message })
        }
};

const logoutUser = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(400).json({
                message: "User does not exist" });
        }

        user.loggedIn = false;
        await user.save();

        res.status(200).json({
            message: "User logged out successfully" });
    } catch (error) {
        res.status(500).json({
            message:"Internal Server error",error: error.message })
    }
};

export {
    registerUser,
    loginUser,
    logoutUser
}