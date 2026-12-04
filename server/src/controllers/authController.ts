import { Request, Response } from 'express';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User, { IUser } from '../models/User';
import ActivationCode from '../models/ActivationCode';
import sendEmail from '../utils/sendEmail';
import { generateLicenseToken } from '../utils/licenseUtils';

const generateToken = (id: string, role: string, clinicId: string, username: string) => {
    return jwt.sign({ id, role, clinicId, username }, process.env.JWT_SECRET || 'secret', {
        expiresIn: '30d',
    });
};

const sendTokenResponse = (user: IUser, statusCode: number, res: Response) => {
    const token = generateToken((user._id as unknown) as string, user.role, user.clinicId, user.username);

    // Generate License Token
    const licenseToken = generateLicenseToken({
        userId: (user._id as unknown) as string,
        email: user.email || '',
        plan: user.plan,
        expiresAt: user.licenseExpiresAt
    });

    const cookieOptions = {
        expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict' as const
    };

    res.status(statusCode)
        .cookie('jwt', token, cookieOptions)
        .json({
            _id: user._id,
            username: user.username,
            role: user.role,
            clinicId: user.clinicId,
            email: user.email,
            isVerified: user.isVerified,
            plan: user.plan,
            licenseExpiresAt: user.licenseExpiresAt,
            licenseToken // Application will store this for offline use
        });
};

export const registerUser = async (req: Request, res: Response) => {
    const { username, email, password, role, activationCode } = req.body;

    if (!activationCode) {
        return res.status(400).json({ message: 'Activation code is required for registration' });
    }

    try {
        // 1. Validate Activation Code
        const codeDoc = await ActivationCode.findOne({ code: activationCode, used: false });
        if (!codeDoc) {
            return res.status(400).json({ message: 'Invalid or already used activation code' });
        }

        const userExists = await User.findOne({
            $or: [{ username }, { email: email || 'nevermatch_placeholder' }]
        });

        if (userExists) {
            return res.status(400).json({ message: 'Username or Email already exists' });
        }

        const passwordHash = await argon2.hash(password);
        const verificationToken = crypto.randomBytes(32).toString('hex');

        let clinicId = req.body.clinicId;
        if (!clinicId) {
            clinicId = crypto.randomBytes(16).toString('hex');
        }

        // 2. Prepare license expiration for Yearly plan
        let licenseExpiresAt: Date | undefined;
        if (codeDoc.plan === 'YEARLY') {
            licenseExpiresAt = new Date();
            licenseExpiresAt.setFullYear(licenseExpiresAt.getFullYear() + 1);
        }

        const user = await User.create({
            username,
            email,
            passwordHash,
            role: role || 'admin',
            clinicId,
            verificationToken,
            isVerified: false,
            plan: codeDoc.plan,
            licenseEmail: email,
            licenseExpiresAt
        });

        // 3. Mark code as used
        codeDoc.used = true;
        codeDoc.usedBy = user._id as any;
        codeDoc.activatedAt = new Date();
        codeDoc.expiresAt = licenseExpiresAt;
        await codeDoc.save();

        // Verification logic...
        const verificationUrl = `${req.protocol}://${req.get('host')}/api/auth/verify-email/${verificationToken}`;
        const message = `Please verify your email by clicking: \n\n ${verificationUrl}`;

        if (user.email) {
            try {
                await sendEmail({
                    email: user.email,
                    subject: 'Email Verification',
                    message
                });
                res.status(201).json({ message: 'User registered. Please check your email to verify account.' });
            } catch (err) {
                console.error('Email could not be sent', err);
                const responseMsg = process.env.NODE_ENV === 'development'
                    ? `User registered, but email failed. Dev link: ${verificationUrl}`
                    : 'User registered, but verification email failed to send.';
                res.status(201).json({ message: responseMsg });
            }
        } else {
            user.isVerified = true;
            await user.save();
            sendTokenResponse(user, 201, res);
        }
    } catch (error) {
        console.error('Registration Error Details:', error);
        res.status(500).json({ message: 'Server error', error: error instanceof Error ? error.message : 'Unknown error' });
    }
};

export const loginUser = async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }

    try {
        const user = await User.findOne({ username });

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check verification in production
        if (!user.isVerified && process.env.NODE_ENV === 'production') {
            return res.status(401).json({ message: 'Please verify your email first' });
        }

        sendTokenResponse(user, 200, res);
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const verifyEmail = async (req: Request, res: Response) => {
    try {
        const user = await User.findOne({ verificationToken: req.params.token });

        if (!user) {
            return res.status(400).json({ message: 'Invalid verification token' });
        }

        user.isVerified = true;
        user.verificationToken = undefined;
        await user.save();

        res.status(200).json({ message: 'Email verified successfully. You can now login.' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

export const forgotPassword = async (req: Request, res: Response) => {
    const { email } = req.body;

    try {
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: 'There is no user with that email' });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        user.resetPasswordToken = resetToken;
        user.resetPasswordTokenExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins
        await user.save();

        const resetUrl = `${req.protocol}://${req.get('host')}/api/auth/reset-password/${resetToken}`;
        const message = `You requested a password reset. Please click: \n\n ${resetUrl}`;

        try {
            await sendEmail({
                email: user.email || '',
                subject: 'Password Reset',
                message
            });
            res.status(200).json({ message: 'Reset email sent' });
        } catch (err) {
            user.resetPasswordToken = undefined;
            user.resetPasswordTokenExpires = undefined;
            await user.save();
            return res.status(500).json({ message: 'Email could not be sent' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

export const resetPassword = async (req: Request, res: Response) => {
    try {
        const user = await User.findOne({
            resetPasswordToken: req.params.token,
            resetPasswordTokenExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }

        user.passwordHash = await argon2.hash(req.body.password);
        user.resetPasswordToken = undefined;
        user.resetPasswordTokenExpires = undefined;
        await user.save();

        res.status(200).json({ message: 'Password reset successful' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

export const logoutUser = async (req: Request, res: Response) => {
    res.cookie('jwt', 'none', {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true,
    });
    res.status(200).json({ message: 'Logged out' });
};

export const getMe = async (req: any, res: Response) => {
    try {
        const user = await User.findById(req.user.id).select('-passwordHash');
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};
