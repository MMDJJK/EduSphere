import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema(
  {
    subjectName: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
    },
    subjectCode: {
      type: String,
      required: [true, 'Subject code is required'],
      trim: true,
      uppercase: true,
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
    description: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    collection: 'subjects',
    timestamps: true,
  }
)

subjectSchema.index({ subjectCode: 1, branch: 1 }, { unique: true })
subjectSchema.index({ branch: 1, semester: 1 })

export const Subject = mongoose.model('Subject', subjectSchema)
