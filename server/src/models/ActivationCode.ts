import mongoose, { Schema, Document } from 'mongoose';

export interface IActivationCode extends Document {
    code: string;
    plan: 'YEARLY' | 'LIFETIME';
    used: boolean;
    usedBy?: mongoose.Types.ObjectId;
    activatedAt?: Date;
    expiresAt?: Date;
    createdAt: Date;
}

const ActivationCodeSchema: Schema = new Schema({
    code: { type: String, required: true, unique: true },
    plan: { type: String, enum: ['YEARLY', 'LIFETIME'], required: true },
    used: { type: Boolean, default: false },
    usedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    activatedAt: { type: Date },
    expiresAt: { type: Date },
}, { timestamps: true });

export default mongoose.model<IActivationCode>('ActivationCode', ActivationCodeSchema);
