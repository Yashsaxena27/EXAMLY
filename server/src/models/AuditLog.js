import mongoose from 'mongoose';

export const AUDIT_EVENT_TYPES = [
  'USER_REGISTERED',
  'LOGIN_SUCCESS',
  'LOGIN_FAILURE',
  'LOGOUT',
  'ADMIN_QUESTION_CREATED',
  'ADMIN_QUESTION_UPDATED',
  'ADMIN_QUESTION_DELETED',
  'EXAM_STARTED',
  'EXAM_SUBMITTED',
  'EXAM_AUTO_SUBMITTED',
  'ACCESS_DENIED',
  'SECURITY_VALIDATION_FAILURE',
];

export const AUDIT_OUTCOMES = ['success', 'failure', 'denied'];

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    eventType: {
      type: String,
      enum: AUDIT_EVENT_TYPES,
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    resourceType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    resourceId: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    outcome: {
      type: String,
      enum: AUDIT_OUTCOMES,
      required: true,
    },
    requestId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    versionKey: false,
  }
);

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ eventType: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ actorId: 1, timestamp: -1 });

function rejectMutation() {
  throw new Error('AuditLog records are append-only and cannot be modified or deleted');
}

auditLogSchema.pre('updateOne', rejectMutation);
auditLogSchema.pre('updateMany', rejectMutation);
auditLogSchema.pre('findOneAndUpdate', rejectMutation);
auditLogSchema.pre('replaceOne', rejectMutation);
auditLogSchema.pre('deleteOne', rejectMutation);
auditLogSchema.pre('deleteMany', rejectMutation);
auditLogSchema.pre('findOneAndDelete', rejectMutation);

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
