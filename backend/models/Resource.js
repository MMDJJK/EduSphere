import mongoose from 'mongoose'

export const RESOURCE_CATEGORIES = [
  'Lecture Notes',
  'Study Materials',
  'Previous Year Question Papers',
  'Programming Resources',
  'Practical Manuals',
  'Assignments',
  'Reference Materials',
  'Video Tutorials',
]

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Resource title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Resource description is required'],
      trim: true,
      maxlength: 2000,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject reference is required'],
    },
    course: {
      type: String,
      default: 'B.Tech',
      trim: true,
    },
    branch: {
      type: String,
      required: [true, 'Branch is required'],
      trim: true,
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: 1,
      max: 12,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: RESOURCE_CATEGORIES,
    },
    keywords: {
      type: [String],
      default: [],
    },
    fileUrl: {
      type: String,
      required: [true, 'File URL is required'],
    },
    publicId: {
      type: String,
      required: [true, 'Cloudinary publicId is required'],
    },
    fileType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      default: 0,
      min: 0,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    downloadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalRatings: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    collection: 'resources',
    timestamps: true,
  }
)

resourceSchema.index({ title: 'text', description: 'text', keywords: 'text' })
resourceSchema.index({ branch: 1, semester: 1, subject: 1 })
resourceSchema.index({ status: 1, createdAt: -1 })
resourceSchema.index({ category: 1 })
resourceSchema.index({ uploadedBy: 1 })

export const Resource = mongoose.model('Resource', resourceSchema)
