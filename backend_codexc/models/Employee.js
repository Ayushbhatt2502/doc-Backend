const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema(
{
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    minlength: [2, 'First name must be at least 2 characters'],
    maxlength: [50, 'First name cannot exceed 50 characters']
  },

  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    minlength: [2, 'Last name must be at least 2 characters'],
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },

  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,   
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },

  phone: {
    type: String,
    trim: true,
    match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
  },

  department: {
    type: String,
    trim: true,
    maxlength: [100, 'Department name too long']
  },

  position: {
    type: String,
    trim: true,
    maxlength: [100, 'Position name too long']
  },

  joinDate: {
    type: Date,
    validate: {
      validator: function (value) {
        return value <= new Date();
      },
      message: 'Join date cannot be in the future'
    }
  },

  verificationCode: {
    type: String,
    required: true,
    unique: true,  
    uppercase: true,
    trim: true,
    minlength: 6,
    maxlength: 20
  }

},
{
  timestamps: true
}
);

//  Virtual field
EmployeeSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

//  Include virtuals
EmployeeSchema.set('toJSON', { virtuals: true });
EmployeeSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Employee', EmployeeSchema);