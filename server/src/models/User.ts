import mongoose, { Schema, Document } from 'mongoose';
import argon2 from 'argon2';

export interface IUser extends Document {
    username: string;
    email?: string;
    passwordHash: string;
    role: 'admin' | 'staff' | 'demo';
    clinicId: string;
    isVerified: boolean;
    verificationToken?: string;
    resetPasswordToken?: string;
    resetPasswordTokenExpires?: Date;
    plan: 'YEARLY' | 'LIFETIME';
    licenseEmail?: string;
    licenseExpiresAt?: Date;
    comparePassword(password: string): Promise<boolean>;
}

const UserSchema: Schema = new Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, unique: true, sparse: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'staff', 'demo'], default: 'admin' },
    clinicId: { type: String, required: true },
    isVerified: { type: Boolean, default: false },
    verificationToken: { type: String },
    resetPasswordToken: { type: String },
    resetPasswordTokenExpires: { type: Date },
    plan: { type: String, enum: ['YEARLY', 'LIFETIME'] },
    licenseEmail: { type: String },
    licenseExpiresAt: { type: Date },
}, { timestamps: true });

UserSchema.methods.comparePassword = async function (password: string): Promise<boolean> {
    try {
        return await argon2.verify(this.passwordHash, password);
    } catch (err) {
        console.error('Password verification error:', err);
        return false;
    }
};

export default mongoose.model<IUser>('User', UserSchema);
